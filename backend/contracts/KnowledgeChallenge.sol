// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint32, externalEuint8, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * KnowledgeChallenge - FHEVM-powered encrypted Q&A and scoring contract.
 *
 * Key points:
 * - Users submit encrypted answers (externalEuint8 + proof)
 * - Contract compares with encrypted correct answer (ebool) and stores encrypted result
 * - Scores are always stored as encrypted euint32
 * - Unlock checks are performed homomorphically and returned as encrypted booleans
 * - ACL: contract keeps internal access with allowThis; users are granted access to decrypt
 *
 * All application features are implemented in this single contract per requirement.
 */
contract KnowledgeChallenge is ZamaEthereumConfig {
	struct UserProgress {
		euint32 encScore; // encrypted score
		uint256 currentLevel; // plaintext level (for UX only)
	}

	struct Question {
		string text; // plaintext question text
		euint8 encCorrect; // encrypted correct answer (0=A,1=B,2=C,3=D)
		euint32 encPoint; // encrypted point value awarded on correct answer
		bool exists;
	}

	address public owner;
	uint256 public questionsCount;

	mapping(uint256 => Question) private _questions;
	mapping(address => UserProgress) private _userProgress;
	mapping(address => ebool) private _lastIsCorrect; // last encrypted correctness result per user
	mapping(address => ebool) private _lastUnlock; // last encrypted unlock check per user

	event QuestionUpserted(uint256 indexed id, string text);
	event AnswerSubmitted(address indexed user, uint256 indexed questionId);
	event UnlockChecked(address indexed user);

	modifier onlyOwner() {
		require(msg.sender == owner, "Only owner");
		_;
	}

	constructor() {
		owner = msg.sender;

		// Provide real default questions (all with B as the correct option to match encCorrect = 1)
		// Keeping encPoint uniform for simplicity; owner can upsert later if needed.
		// text is returned by _defaultQuestionText(i).

		// Auto-seed 10 questions at deployment (each 5 points)
		for (uint256 i = 0; i < 10; i++) {
			_questions[i] = Question({
				text: _defaultQuestionText(i),
				encCorrect: FHE.asEuint8(1), // Default correct answer: B (1)
				encPoint: FHE.asEuint32(5), // 5 points
				exists: true
			});
			FHE.allowThis(_questions[i].encCorrect);
			FHE.allowThis(_questions[i].encPoint);
		}
		questionsCount = 10;
	}

	function _defaultQuestionText(uint256 idx) internal pure returns (string memory) {
		if (idx == 0) {
			return "What does EVM stand for?\nA) Event Version Manager\nB) Ethereum Virtual Machine\nC) External Value Module\nD) Enhanced Verification Model";
		} else if (idx == 1) {
			return "Which Ethereum test network is commonly used today?\nA) Ropsten\nB) Sepolia\nC) Kovan\nD) Morden";
		} else if (idx == 2) {
			return "What pays for smart contract execution on Ethereum?\nA) Tokens\nB) Gas\nC) Bandwidth\nD) Storage";
		} else if (idx == 3) {
			return "Which consensus does Ethereum use after the Merge?\nA) Proof of Work\nB) Proof of Stake\nC) Delegated PoS\nD) Practical BFT";
		} else if (idx == 4) {
			return "Which standard defines fungible tokens?\nA) ERC-721\nB) ERC-20\nC) ERC-1155\nD) ERC-777";
		} else if (idx == 5) {
			return "What is the typical length of an Ethereum address?\nA) 32 bytes\nB) 20 bytes\nC) 16 bytes\nD) 64 bytes";
		} else if (idx == 6) {
			return "What does FHE stand for?\nA) Fast Hash Encoding\nB) Fully Homomorphic Encryption\nC) Functional Host Engine\nD) Fixed Header Extension";
		} else if (idx == 7) {
			return "What is the default Hardhat chain ID?\nA) 1\nB) 31337\nC) 5\nD) 11155111";
		} else if (idx == 8) {
			return "Which type in Solidity stores an account or contract address?\nA) string\nB) address\nC) bytes32\nD) uint160";
		} else if (idx == 9) {
			return "Which function visibility allows external calls only?\nA) public\nB) external\nC) internal\nD) private";
		}
		return "Question - choose A/B/C/D.";
	}

	/* ------------------------------ Owner actions ------------------------------ */

	/**
	 * Upsert a question with encrypted correct answer and encrypted point value.
	 * The encrypted inputs must be produced with Relayer SDK on the client side.
	 */
	function upsertQuestion(
		uint256 id,
		string calldata text,
		externalEuint8 encCorrectInput,
		bytes calldata encCorrectProof,
		externalEuint32 encPointInput,
		bytes calldata encPointProof
	) external onlyOwner {
		// Import external encrypted values
		euint8 encCorrect = FHE.fromExternal(encCorrectInput, encCorrectProof);
		euint32 encPoint = FHE.fromExternal(encPointInput, encPointProof);

		_questions[id] = Question({text: text, encCorrect: encCorrect, encPoint: encPoint, exists: true});
		// Ensure the contract can access these ciphertexts across transactions
		FHE.allowThis(_questions[id].encCorrect);
		FHE.allowThis(_questions[id].encPoint);

		if (id + 1 > questionsCount) {
			questionsCount = id + 1;
		}

		emit QuestionUpserted(id, text);
	}

	/* --------------------------------- Public --------------------------------- */

	/**
	 * Submit an encrypted answer for a given question.
	 * Stores encrypted isCorrect and updates encrypted score homomorphically.
	 */
	function submitEncryptedAnswer(
		uint256 questionId,
		externalEuint8 encAnswerInput,
		bytes calldata encAnswerProof
	) external {
		require(_questions[questionId].exists, "Question not found");

		// Import user's encrypted answer
		euint8 encAnswer = FHE.fromExternal(encAnswerInput, encAnswerProof);

		// Homomorphic comparison
		ebool isCorrect = FHE.eq(encAnswer, _questions[questionId].encCorrect);

		// Persist last correctness result and ACL for user to decrypt
		_lastIsCorrect[msg.sender] = isCorrect;
		FHE.allow(_lastIsCorrect[msg.sender], msg.sender);
		FHE.allowThis(_lastIsCorrect[msg.sender]);

		// Update encrypted score: score += isCorrect ? encPoint : 0
		UserProgress storage up = _userProgress[msg.sender];
		euint32 increment = FHE.select(isCorrect, _questions[questionId].encPoint, FHE.asEuint32(0));
		up.encScore = FHE.add(up.encScore, increment);
		FHE.allowThis(up.encScore);
		FHE.allow(up.encScore, msg.sender); // allow the user to decrypt their score

		emit AnswerSubmitted(msg.sender, questionId);
	}

	/**
	 * Check unlock condition with an external encrypted threshold.
	 * Stores the encrypted result for the caller to decrypt off-chain.
	 */
	function checkUnlock(
		externalEuint32 encRequiredInput,
		bytes calldata encRequiredProof
	) external {
		euint32 encRequired = FHE.fromExternal(encRequiredInput, encRequiredProof);
		ebool canUnlock = FHE.ge(_userProgress[msg.sender].encScore, encRequired);

		_lastUnlock[msg.sender] = canUnlock;
		FHE.allow(_lastUnlock[msg.sender], msg.sender);
		FHE.allowThis(_lastUnlock[msg.sender]);

		emit UnlockChecked(msg.sender);
	}

	/* ---------------------------------- Views --------------------------------- */

	function getQuestionText(uint256 id) external view returns (string memory) {
		require(_questions[id].exists, "Question not found");
		return _questions[id].text;
	}

	function getLastIsCorrect() external view returns (ebool) {
		return _lastIsCorrect[msg.sender];
	}

	function getLastUnlock() external view returns (ebool) {
		return _lastUnlock[msg.sender];
	}

	function getMyScore() external view returns (euint32) {
		return _userProgress[msg.sender].encScore;
	}

	function getUserLevel(address user) external view returns (uint256) {
		return _userProgress[user].currentLevel;
	}

	/* ---------------------------- Optional plain ops --------------------------- */

	/**
	 * Set level in plaintext (off-chain gated by decrypting checkUnlock result).
	 * This does not reveal the score; it only changes an UX-oriented field.
	 */
	function setMyLevel(uint256 newLevel) external {
		_userProgress[msg.sender].currentLevel = newLevel;
	}

	/* ---------------------------------- Admin --------------------------------- */

	function transferOwnership(address newOwner) external onlyOwner {
		require(newOwner != address(0), "Zero address");
		owner = newOwner;
	}
}


