import { useCallback, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { useEthers } from "./hooks/useEthers";
import { useFhevm } from "./fhevm/useFhevm";
import { KnowledgeChallengeABI } from "./abi/KnowledgeChallengeABI";
import { KnowledgeChallengeAddresses } from "./abi/KnowledgeChallengeAddresses";
import { FhevmDecryptionSignature } from "./fhevm/FhevmDecryptionSignature";
import { GenericStringInMemoryStorage } from "./fhevm/GenericStringStorage";

// Component styles
const styles = {
	container: {
		fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
		minHeight: "100vh",
		background: "#ffffff",
		color: "#1a1a1a",
	},
	header: {
		background: "#2c3e50",
		color: "#ffffff",
		padding: "28px 24px",
		boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
	},
	headerTitle: {
		margin: 0,
		fontSize: "32px",
		fontWeight: "600",
		letterSpacing: "-0.5px",
	},
	headerSubtitle: {
		margin: "8px 0 0 0",
		fontSize: "15px",
		opacity: 0.9,
		fontWeight: "400",
	},
	main: {
		maxWidth: "1200px",
		margin: "0 auto",
		padding: "32px 24px",
	},
	connectionPanel: {
		background: "#f8f9fa",
		border: "2px solid #dee2e6",
		borderRadius: "12px",
		padding: "20px 24px",
		marginBottom: "32px",
	},
	connectionRow: {
		display: "flex",
		gap: "16px",
		alignItems: "center",
		flexWrap: "wrap" as const,
	},
	button: {
		padding: "10px 20px",
		fontSize: "14px",
		fontWeight: "500",
		borderRadius: "8px",
		border: "none",
		cursor: "pointer",
		transition: "all 0.2s",
		background: "#3498db",
		color: "#ffffff",
	},
	buttonDisabled: {
		background: "#95a5a6",
		cursor: "not-allowed",
	},
	buttonSuccess: {
		background: "#27ae60",
	},
	buttonWarning: {
		background: "#e67e22",
	},
	buttonDanger: {
		background: "#e74c3c",
	},
	card: {
		background: "#ffffff",
		border: "2px solid #e0e0e0",
		borderRadius: "12px",
		padding: "24px",
		marginBottom: "24px",
		boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
	},
	cardTitle: {
		margin: "0 0 20px 0",
		fontSize: "20px",
		fontWeight: "600",
		color: "#2c3e50",
		borderBottom: "2px solid #3498db",
		paddingBottom: "10px",
	},
	grid: {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
		gap: "24px",
	},
	input: {
		padding: "10px 14px",
		fontSize: "14px",
		borderRadius: "6px",
		border: "2px solid #dee2e6",
		background: "#ffffff",
		color: "#1a1a1a",
		width: "100%",
		boxSizing: "border-box" as const,
	},
	label: {
		display: "block",
		marginBottom: "16px",
		fontSize: "14px",
		fontWeight: "500",
		color: "#495057",
	},
	infoBox: {
		padding: "12px 16px",
		borderRadius: "8px",
		marginBottom: "12px",
		fontSize: "14px",
		background: "#e8f4f8",
		border: "1px solid #bee5eb",
		color: "#0c5460",
	},
	successBox: {
		padding: "12px 16px",
		borderRadius: "8px",
		marginBottom: "12px",
		fontSize: "14px",
		background: "#d4edda",
		border: "1px solid #c3e6cb",
		color: "#155724",
	},
	warningBox: {
		padding: "12px 16px",
		borderRadius: "8px",
		marginBottom: "12px",
		fontSize: "14px",
		background: "#fff3cd",
		border: "1px solid #ffeeba",
		color: "#856404",
	},
	errorBox: {
		padding: "12px 16px",
		borderRadius: "8px",
		marginBottom: "12px",
		fontSize: "14px",
		background: "#f8d7da",
		border: "1px solid #f5c6cb",
		color: "#721c24",
	},
	badge: {
		display: "inline-block",
		padding: "4px 12px",
		borderRadius: "12px",
		fontSize: "12px",
		fontWeight: "600",
		background: "#e9ecef",
		color: "#495057",
	},
	badgeSuccess: {
		background: "#d4edda",
		color: "#155724",
	},
	badgeWarning: {
		background: "#fff3cd",
		color: "#856404",
	},
	questionBox: {
		background: "#f8f9fa",
		padding: "20px",
		borderRadius: "8px",
		marginBottom: "20px",
		border: "2px solid #dee2e6",
		minHeight: "60px",
		display: "flex",
		alignItems: "center",
		fontSize: "16px",
		fontWeight: "500",
		color: "#2c3e50",
		whiteSpace: "pre-wrap" as const,
		lineHeight: "1.6",
	},
	buttonGroup: {
		display: "flex",
		gap: "10px",
		flexWrap: "wrap" as const,
		marginTop: "12px",
	},
	resultItem: {
		padding: "10px 14px",
		background: "#f8f9fa",
		borderRadius: "6px",
		marginBottom: "8px",
		fontSize: "13px",
		color: "#495057",
		border: "1px solid #dee2e6",
	},
	adminPanel: {
		background: "#fff8e1",
		border: "2px solid #ffd54f",
		borderRadius: "12px",
		padding: "24px",
		marginBottom: "32px",
	},
	sidebar: {
		width: "240px",
		background: "#f1f3f5",
		border: "2px solid #e0e0e0",
		borderRadius: "12px",
		padding: "16px",
		height: "fit-content" as const,
	},
	navTitle: {
		margin: "0 0 12px 0",
		fontSize: "14px",
		fontWeight: 700,
		color: "#2c3e50",
	},
	navItem: {
		display: "block",
		width: "100%",
		textAlign: "left" as const,
		padding: "10px 12px",
		borderRadius: "8px",
		border: "2px solid #dee2e6",
		background: "#ffffff",
		cursor: "pointer",
		fontSize: "14px",
		marginBottom: "8px",
		color: "#2c3e50",
		fontWeight: 600,
	},
	navItemActive: {
		border: "2px solid #3498db",
		background: "#e8f4f8",
		color: "#1a6fa1",
	},
};

const normalizeEncryptedBoolean = (value: any): "1" | "0" | undefined => {
	if (value === undefined || value === null) return undefined;
	if (typeof value === "boolean") return value ? "1" : "0";
	if (typeof value === "number") {
		if (value === 1) return "1";
		if (value === 0) return "0";
	}
	const s = String(value).trim().toLowerCase();
	if (s === "1" || s === "true" || s === "yes") return "1";
	if (s === "0" || s === "false" || s === "no") return "0";
	return undefined;
};

export function App() {
	const { provider, readonlyProvider, signer, address, chainId, isConnected, connect, requestSwitchToLocal } =
		useEthers();

	const [storage] = useState(() => new GenericStringInMemoryStorage());
	const mockChains = useMemo(() => ({ 31337: "http://localhost:8545" }), []);
	const { instance, status: fhevmStatus, error: fhevmError, refresh: fhevmRefresh } = useFhevm({
		provider,
		chainId,
		initialMockChains: mockChains,
		enabled: true,
	});

	const [activeView, setActiveView] = useState<"answer" | "score" | "admin">("answer");

	const contractInfo = useMemo(() => {
		if (!chainId) return undefined;
		const entry = KnowledgeChallengeAddresses[chainId.toString() as keyof typeof KnowledgeChallengeAddresses];
		if (!entry?.address || entry.address === ethers.ZeroAddress) return undefined;
		return { address: entry.address as `0x${string}`, chainId: entry.chainId ?? chainId };
	}, [chainId]);

	const [questionId, setQuestionId] = useState<number>(0);
	const [questionText, setQuestionText] = useState<string>("");
	const [answer, setAnswer] = useState<number>(0);

	const [message, setMessage] = useState<string>("");
	const [messageType, setMessageType] = useState<"info" | "success" | "warning" | "error">("info");
	const [lastIsCorrectHandle, setLastIsCorrectHandle] = useState<string | undefined>(undefined);
	const [lastUnlockHandle, setLastUnlockHandle] = useState<string | undefined>(undefined);
	const [clearCorrect, setClearCorrect] = useState<string | undefined>(undefined);
	const [clearUnlock, setClearUnlock] = useState<string | undefined>(undefined);
	const [scoreHandle, setScoreHandle] = useState<string | undefined>(undefined);
	const [clearScore, setClearScore] = useState<string | undefined>(undefined);
	const [owner, setOwner] = useState<string | undefined>(undefined);

	const readContract = useMemo(() => {
		if (!readonlyProvider || !contractInfo) return undefined;
		return new ethers.Contract(contractInfo.address, KnowledgeChallengeABI, readonlyProvider);
	}, [readonlyProvider, contractInfo]);

	const writeContract = useMemo(() => {
		if (!signer || !contractInfo) return undefined;
		return new ethers.Contract(contractInfo.address, KnowledgeChallengeABI, signer);
	}, [signer, contractInfo]);

	const showMessage = useCallback((msg: string, type: "info" | "success" | "warning" | "error" = "info") => {
		setMessage(msg);
		setMessageType(type);
	}, []);

	const refreshQuestion = useCallback(async () => {
		if (!readContract) {
			setQuestionText("");
			return;
		}
		try {
			const txt: string = await readContract.getQuestionText(questionId);
			setQuestionText(txt);
		} catch (e: any) {
			const errorMsg = e?.message || e?.data?.message || e?.reason || String(e || "");
			if (errorMsg.includes("Question not found") || errorMsg.includes("reverted")) {
				setQuestionText("");
			} else {
				console.warn("Failed to load question:", errorMsg);
				setQuestionText("");
			}
		}
	}, [readContract, questionId]);

	useEffect(() => {
		refreshQuestion();
	}, [refreshQuestion]);

	useEffect(() => {
		const run = async () => {
			try {
				if (!readContract) {
					setOwner(undefined);
					return;
				}
				const o: string = await readContract.owner();
				setOwner(o);
			} catch {
				setOwner(undefined);
			}
		};
		run();
	}, [readContract]);

	const refreshScoreHandle = useCallback(async () => {
		if (!readContract) {
			setScoreHandle(undefined);
			setClearScore(undefined);
			return;
		}
		try {
			setClearScore(undefined);
			const h: string = await readContract.getMyScore();
			setScoreHandle(h);
		} catch {
			setScoreHandle(undefined);
			setClearScore(undefined);
		}
	}, [readContract]);

	const refreshCorrectHandle = useCallback(async () => {
		if (!readContract) {
			setLastIsCorrectHandle(undefined);
			setClearCorrect(undefined);
			return;
		}
		try {
			setClearCorrect(undefined);
			const h: string = await readContract.getLastIsCorrect();
			setLastIsCorrectHandle(h);
		} catch {
			setLastIsCorrectHandle(undefined);
			setClearCorrect(undefined);
		}
	}, [readContract]);

	const refreshUnlockHandle = useCallback(async () => {
		if (!readContract) {
			setLastUnlockHandle(undefined);
			setClearUnlock(undefined);
			return;
		}
		try {
			setClearUnlock(undefined);
			const h: string = await readContract.getLastUnlock();
			setLastUnlockHandle(h);
		} catch {
			setLastUnlockHandle(undefined);
			setClearUnlock(undefined);
		}
	}, [readContract]);

	const submitAnswer = useCallback(async () => {
		if (!instance || !writeContract || !signer || !address) return;
		try {
			// Clear previous result
			setClearCorrect(undefined);
			
			showMessage("Encrypting your answer securely...", "info");
			const input = instance.createEncryptedInput(writeContract.target as `0x${string}`, address as `0x${string}`);
			input.add8(BigInt(answer));
			const enc = await input.encrypt();

			showMessage("Submitting encrypted answer to blockchain...", "info");
			const tx = await writeContract.submitEncryptedAnswer(questionId, enc.handles[0], enc.inputProof);
			await tx.wait();

			showMessage("Answer submitted successfully! Fetching results...", "success");
			await refreshCorrectHandle();
			await refreshScoreHandle();
		} catch (e: any) {
			const errorMsg = e?.message || String(e);
			showMessage(`Failed to submit answer: ${errorMsg}`, "error");
		}
	}, [instance, writeContract, signer, address, answer, questionId, refreshCorrectHandle, refreshScoreHandle, showMessage]);

	const decryptLastIsCorrect = useCallback(async () => {
		if (!instance || !signer || !contractInfo || !lastIsCorrectHandle) return;
		if (lastIsCorrectHandle === ethers.ZeroHash) {
			setClearCorrect("0");
			showMessage("No result available to decrypt", "warning");
			return;
		}
		try {
			showMessage("Preparing decryption signature...", "info");
			const sig = await FhevmDecryptionSignature.loadOrSign(instance, [contractInfo.address], signer, storage);
			if (!sig) {
				showMessage("Failed to prepare decryption signature", "error");
				return;
			}
			showMessage("Decrypting your result...", "info");
			const res = await instance.userDecrypt(
				[{ handle: lastIsCorrectHandle, contractAddress: contractInfo.address }],
				sig.privateKey,
				sig.publicKey,
				sig.signature,
				sig.contractAddresses,
				sig.userAddress,
				sig.startTimestamp,
				sig.durationDays
			);
			const raw = (res as any)[lastIsCorrectHandle];
			let normalized = normalizeEncryptedBoolean(raw);
			if (normalized === undefined) {
				const first = Object.values(res as any)[0];
				normalized = normalizeEncryptedBoolean(first);
			}
			setClearCorrect(normalized);
			if (normalized === "1") {
				showMessage("Congratulations! Your answer is correct! 🎉", "success");
			} else if (normalized === "0") {
				showMessage("Your answer was incorrect. Try again!", "warning");
			} else {
				showMessage("Unexpected decryption result. Please try again.", "warning");
			}
		} catch (e: any) {
			const errorMsg = e?.message || String(e);
			showMessage(`Failed to decrypt result: ${errorMsg}`, "error");
		}
	}, [instance, signer, contractInfo, lastIsCorrectHandle, storage, showMessage]);

	const decryptLastUnlock = useCallback(async () => {
		if (!instance || !signer || !contractInfo || !lastUnlockHandle) return;
		if (lastUnlockHandle === ethers.ZeroHash) {
			setClearUnlock("0");
			showMessage("No unlock check result available", "warning");
			return;
		}
		try {
			showMessage("Preparing decryption signature...", "info");
			const sig = await FhevmDecryptionSignature.loadOrSign(instance, [contractInfo.address], signer, storage);
			if (!sig) {
				showMessage("Failed to prepare decryption signature", "error");
				return;
			}
			showMessage("Decrypting unlock status...", "info");
			const res = await instance.userDecrypt(
				[{ handle: lastUnlockHandle, contractAddress: contractInfo.address }],
				sig.privateKey,
				sig.publicKey,
				sig.signature,
				sig.contractAddresses,
				sig.userAddress,
				sig.startTimestamp,
				sig.durationDays
			);
			const raw = (res as any)[lastUnlockHandle];
			let normalized = normalizeEncryptedBoolean(raw);
			if (normalized === undefined) {
				const first = Object.values(res as any)[0];
				normalized = normalizeEncryptedBoolean(first);
			}
			setClearUnlock(normalized);
			if (normalized === "1") {
				showMessage("Access granted! You have unlocked this level! 🔓", "success");
			} else if (normalized === "0") {
				showMessage("Access denied. You need more points to unlock this level.", "warning");
			} else {
				showMessage("Unexpected decryption result. Please try again.", "warning");
			}
		} catch (e: any) {
			const errorMsg = e?.message || String(e);
			showMessage(`Failed to decrypt unlock result: ${errorMsg}`, "error");
		}
	}, [instance, signer, contractInfo, lastUnlockHandle, storage, showMessage]);

	const decryptScore = useCallback(async () => {
		if (!instance || !signer || !contractInfo || !scoreHandle) return;
		if (scoreHandle === ethers.ZeroHash) {
			setClearScore("0");
			showMessage("Your score is 0 points", "info");
			return;
		}
		try {
			showMessage("Preparing decryption signature...", "info");
			const sig = await FhevmDecryptionSignature.loadOrSign(instance, [contractInfo.address], signer, storage);
			if (!sig) {
				showMessage("Failed to prepare decryption signature", "error");
				return;
			}
			showMessage("Decrypting your score...", "info");
			const res = await instance.userDecrypt(
				[{ handle: scoreHandle, contractAddress: contractInfo.address }],
				sig.privateKey,
				sig.publicKey,
				sig.signature,
				sig.contractAddresses,
				sig.userAddress,
				sig.startTimestamp,
				sig.durationDays
			);
			const score = (res[scoreHandle] ?? "0").toString();
			setClearScore(score);
			showMessage(`Your current score: ${score} ${score === "1" ? "point" : "points"}`, "success");
		} catch (e: any) {
			const errorMsg = e?.message || String(e);
			showMessage(`Failed to decrypt score: ${errorMsg}`, "error");
		}
	}, [instance, signer, contractInfo, scoreHandle, storage, showMessage]);

	const checkUnlock = useCallback(
		async (required: number) => {
			if (!instance || !writeContract || !signer || !address) return;
			try {
				// Clear previous result
				setClearUnlock(undefined);
				
				showMessage(`Checking if you have ${required} points to unlock...`, "info");
				const input = instance.createEncryptedInput(
					writeContract.target as `0x${string}`,
					address as `0x${string}`
				);
				input.add32(BigInt(required));
				const enc = await input.encrypt();

				showMessage("Submitting unlock request...", "info");
				const tx = await writeContract.checkUnlock(enc.handles[0], enc.inputProof);
				await tx.wait();
				showMessage("Unlock check completed. Fetching result...", "success");
				await refreshUnlockHandle();
			} catch (e: any) {
				const errorMsg = e?.message || String(e);
				showMessage(`Failed to check unlock: ${errorMsg}`, "error");
			}
		},
		[instance, writeContract, signer, address, refreshUnlockHandle, showMessage]
	);

	// Admin: upsert question
	const [adminQId, setAdminQId] = useState<number>(0);
	const [adminQuestionText, setAdminQuestionText] = useState<string>("");
	const [adminOptionA, setAdminOptionA] = useState<string>("");
	const [adminOptionB, setAdminOptionB] = useState<string>("");
	const [adminOptionC, setAdminOptionC] = useState<string>("");
	const [adminOptionD, setAdminOptionD] = useState<string>("");
	const [adminCorrect, setAdminCorrect] = useState<number>(0);
	const [adminPoints, setAdminPoints] = useState<number>(1);
	const [useSimpleMode, setUseSimpleMode] = useState<boolean>(false);

	const upsertQuestion = useCallback(async () => {
		if (!instance) {
			showMessage(`FHEVM system not ready. Please wait for initialization or connect your wallet.`, "error");
			return;
		}
		if (!writeContract) {
			showMessage("Smart contract not available. Please ensure contract is deployed and wallet is connected.", "error");
			return;
		}
		if (!signer || !address) {
			showMessage("Wallet not connected. Please connect your wallet first.", "error");
			return;
		}

		// Build final question text
		let finalText = "";
		if (useSimpleMode) {
			if (!adminQuestionText.trim()) {
				showMessage("Please enter the complete question text with options.", "warning");
				return;
			}
			finalText = adminQuestionText.trim();
		} else {
			if (!adminQuestionText.trim()) {
				showMessage("Please enter the question text.", "warning");
				return;
			}
			if (!adminOptionA.trim() || !adminOptionB.trim() || !adminOptionC.trim() || !adminOptionD.trim()) {
				showMessage("Please fill in all four options (A, B, C, D).", "warning");
				return;
			}
			finalText = `${adminQuestionText.trim()}\n\nA) ${adminOptionA.trim()}\nB) ${adminOptionB.trim()}\nC) ${adminOptionC.trim()}\nD) ${adminOptionD.trim()}`;
		}

		try {
			showMessage("Encrypting correct answer securely...", "info");
			const inputCorrect = instance.createEncryptedInput(
				writeContract.target as `0x${string}`,
				address as `0x${string}`
			);
			inputCorrect.add8(BigInt(adminCorrect));
			const encCorrect = await inputCorrect.encrypt();

			showMessage("Encrypting point value...", "info");
			const inputPoints = instance.createEncryptedInput(
				writeContract.target as `0x${string}`,
				address as `0x${string}`
			);
			inputPoints.add32(BigInt(adminPoints));
			const encPoints = await inputPoints.encrypt();

			showMessage("Publishing question to blockchain...", "info");
			const tx = await writeContract.upsertQuestion(
				adminQId,
				finalText,
				encCorrect.handles[0],
				encCorrect.inputProof,
				encPoints.handles[0],
				encPoints.inputProof
			);
			await tx.wait();
			showMessage("Question successfully published!", "success");
			if (adminQId === questionId) {
				await refreshQuestion();
			}
		} catch (e: any) {
			const errorMsg = e?.message || String(e);
			showMessage(`Failed to publish question: ${errorMsg}`, "error");
		}
	}, [instance, writeContract, signer, address, adminQId, adminQuestionText, adminOptionA, adminOptionB, adminOptionC, adminOptionD, adminCorrect, adminPoints, useSimpleMode, questionId, refreshQuestion, showMessage]);

	const getMessageStyle = () => {
		switch (messageType) {
			case "success":
				return styles.successBox;
			case "warning":
				return styles.warningBox;
			case "error":
				return styles.errorBox;
			default:
				return styles.infoBox;
		}
	};

	const getFhevmStatusBadge = () => {
		if (fhevmStatus === "ready") {
			return <span style={{ ...styles.badge, ...styles.badgeSuccess }}>Ready</span>;
		}
		return <span style={{ ...styles.badge, ...styles.badgeWarning }}>{fhevmStatus}</span>;
	};

	return (
		<div style={styles.container}>
			<header style={styles.header}>
				<h1 style={styles.headerTitle}>Encrypted Knowledge Challenge</h1>
				<p style={styles.headerSubtitle}>
					Privacy-preserving learning platform powered by Fully Homomorphic Encryption
				</p>
			</header>

			<main style={styles.main}>
				<div style={styles.connectionPanel}>
					<div style={styles.connectionRow}>
						<button
							onClick={connect}
							disabled={isConnected}
							style={{
								...styles.button,
								...(isConnected ? { ...styles.buttonSuccess, ...styles.buttonDisabled } : {}),
							}}
						>
							{isConnected ? "✓ Wallet Connected" : "Connect Wallet"}
						</button>
						{!isConnected && (
							<button onClick={requestSwitchToLocal} style={{ ...styles.button, ...styles.buttonWarning }}>
								Switch to Local Network
							</button>
						)}
						<button onClick={fhevmRefresh} style={styles.button}>
							↻ Refresh System
						</button>
					</div>
					<div style={{ marginTop: "16px", display: "flex", gap: "20px", flexWrap: "wrap", fontSize: "14px" }}>
						<div>
							<strong>Network:</strong> {chainId ? `Chain ${chainId}` : "Not connected"}
						</div>
						<div>
							<strong>Address:</strong>{" "}
							{address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Not connected"}
						</div>
						<div>
							<strong>FHEVM:</strong> {getFhevmStatusBadge()}
						</div>
						<div>
							<strong>Contract:</strong>{" "}
							{contractInfo?.address ? `${contractInfo.address.slice(0, 6)}...${contractInfo.address.slice(-4)}` : "Not deployed"}
						</div>
					</div>
				</div>

				{message && <div style={getMessageStyle()}>{message}</div>}

				<div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
					<aside style={styles.sidebar}>
						<div style={styles.navTitle}>Navigate</div>
						<button
							style={{
								...styles.navItem,
								...(activeView === "answer" ? styles.navItemActive : {}),
							}}
							onClick={() => setActiveView("answer")}
						>
							📝 Answer
						</button>
						<button
							style={{
								...styles.navItem,
								...(activeView === "score" ? styles.navItemActive : {}),
							}}
							onClick={() => setActiveView("score")}
						>
							🏆 Score & Access
						</button>
						<button
							style={{
								...styles.navItem,
								...(activeView === "admin" ? styles.navItemActive : {}),
							}}
							onClick={() => setActiveView("admin")}
						>
							🔧 Admin
						</button>
					</aside>
					<div style={{ flex: 1 }}>
						{activeView === "answer" && (
							<div style={styles.card}>
								<h2 style={styles.cardTitle}>📝 Answer Questions</h2>
								<p style={{ fontSize: "14px", color: "#6c757d", marginBottom: "20px", lineHeight: "1.5" }}>
									Select a question, choose your answer, and submit. Your answer is encrypted before being sent to the blockchain.
								</p>

								<label style={styles.label}>
									Select Question ID
									<div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
										<input
											type="number"
											value={questionId}
											onChange={(e) => setQuestionId(Number(e.target.value))}
											style={{ ...styles.input, flex: 1 }}
											placeholder="Enter question ID (0, 1, 2...)"
										/>
										<button onClick={refreshQuestion} style={styles.button}>
											📥 Load Question
										</button>
									</div>
								</label>

								<div
									style={{
										...styles.questionBox,
										...(questionText
											? {}
											: { fontStyle: "italic", color: "#6c757d", fontWeight: "normal" }),
									}}
								>
									{questionText || "No question loaded. Enter a question ID and click 'Load Question'."}
								</div>

								<div>
									<label style={{ ...styles.label, marginBottom: "12px" }}>Select Your Answer</label>
									<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
										{[
											{ value: 0, label: "A" },
											{ value: 1, label: "B" },
											{ value: 2, label: "C" },
											{ value: 3, label: "D" },
										].map((option) => (
											<label
												key={option.value}
												style={{
													display: "flex",
													alignItems: "center",
													gap: "10px",
													padding: "14px 18px",
													borderRadius: "8px",
													border: `2px solid ${answer === option.value ? "#27ae60" : "#dee2e6"}`,
													background: answer === option.value ? "#d4edda" : "#ffffff",
													cursor: "pointer",
													transition: "all 0.2s",
													fontWeight: "500",
													fontSize: "16px",
												}}
											>
												<input
													type="radio"
													name="userAnswer"
													value={option.value}
													checked={answer === option.value}
													onChange={(e) => setAnswer(Number(e.target.value))}
													style={{ width: "20px", height: "20px", cursor: "pointer", accentColor: "#27ae60" }}
												/>
												<span>Option {option.label}</span>
											</label>
										))}
									</div>
								</div>

								<div style={styles.buttonGroup}>
									<button
										onClick={submitAnswer}
										disabled={!writeContract || !instance || !questionText}
										style={{
											...styles.button,
											...styles.buttonSuccess,
											...(!writeContract || !instance || !questionText ? styles.buttonDisabled : {}),
											padding: "14px 32px",
											fontSize: "16px",
											fontWeight: "600",
										}}
									>
										🔐 Submit Encrypted Answer
									</button>
								</div>
								{(!writeContract || !instance || !questionText) && (
									<div style={{ fontSize: "13px", color: "#6c757d", marginTop: "8px" }}>
										{!questionText
											? "Please load a question first"
											: "Please ensure wallet is connected and FHEVM is ready"}
									</div>
								)}

								{lastIsCorrectHandle && lastIsCorrectHandle !== ethers.ZeroHash && (
									<div style={{ marginTop: "20px", padding: "16px", background: "#f8f9fa", borderRadius: "8px" }}>
										<div style={{ marginBottom: "12px", fontSize: "15px" }}>
											<strong>Result Status:</strong>{" "}
											{clearCorrect === "1" ? (
												<span style={{ color: "#27ae60", fontWeight: "600" }}>✓ Correct</span>
											) : clearCorrect === "0" ? (
												<span style={{ color: "#e74c3c", fontWeight: "600" }}>✗ Incorrect</span>
											) : (
												<span style={{ color: "#6c757d" }}>🔒 Encrypted</span>
											)}
										</div>
										{clearCorrect === undefined || clearCorrect === null ? (
											<button
												onClick={decryptLastIsCorrect}
												style={{ ...styles.button, ...styles.buttonSuccess, padding: "10px 20px" }}
											>
												🔓 Decrypt Answer Result
											</button>
										) : null}
									</div>
								)}
							</div>
						)}

						{activeView === "score" && (
							<div>
								<div style={styles.card}>
									<h2 style={styles.cardTitle}>🏆 Your Score</h2>
									<p style={{ fontSize: "14px", color: "#6c757d", marginBottom: "20px", lineHeight: "1.5" }}>
										Your score is stored encrypted on the blockchain. Only you can decrypt and view it.
									</p>

									<div style={styles.buttonGroup}>
										<button onClick={refreshScoreHandle} style={{ ...styles.button, padding: "12px 24px" }}>
											↻ Refresh Score
										</button>
										<button
											onClick={decryptScore}
											style={{ ...styles.button, ...styles.buttonSuccess, padding: "12px 24px" }}
										>
											🔓 Decrypt Score
										</button>
									</div>

									<div style={{ marginTop: "20px" }}>
										<div
											style={{
												...styles.questionBox,
												fontSize: "32px",
												fontWeight: "700",
												justifyContent: "center",
												background: clearScore ? "#d4edda" : "#f8f9fa",
												color: "#2c3e50",
											}}
										>
											{clearScore !== undefined && clearScore !== null && scoreHandle && scoreHandle !== ethers.ZeroHash ? (
												<span>{clearScore} Points</span>
											) : scoreHandle && scoreHandle !== ethers.ZeroHash ? (
												<span style={{ fontSize: "18px", fontWeight: "500", color: "#6c757d" }}>
													🔒 Encrypted - Click 'Decrypt Score' to reveal
												</span>
											) : (
												<span style={{ fontSize: "18px", fontWeight: "500", color: "#6c757d", fontStyle: "italic" }}>
													No score data yet - Answer questions to earn points!
												</span>
											)}
										</div>
									</div>

									<div style={{ marginTop: "32px" }}>
										<div style={styles.card}>
											<h3 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "8px", color: "#2c3e50" }}>
												🔓 Check Level Access
											</h3>
											<p style={{ fontSize: "13px", color: "#6c757d", marginBottom: "12px", lineHeight: "1.5" }}>
												Check if you have enough points to unlock a specific level or content.
											</p>
											<div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
												<span style={{ fontSize: "14px", color: "#495057", fontWeight: 600 }}>
													Required Points Threshold
												</span>
												<span style={{ ...styles.badge, ...styles.badgeSuccess, fontSize: "14px" }}>30 points (fixed)</span>
											</div>
											<div style={styles.buttonGroup}>
												<button
													onClick={() => checkUnlock(30)}
													style={{ ...styles.button, ...styles.buttonWarning, padding: "12px 24px", fontWeight: "600" }}
												>
													🔍 Check Access
												</button>
											</div>

											{lastUnlockHandle && lastUnlockHandle !== ethers.ZeroHash && (
												<div style={{ marginTop: "16px", padding: "16px", background: "#f8f9fa", borderRadius: "8px" }}>
													<div style={{ marginBottom: "12px", fontSize: "15px" }}>
														<strong>Access Status:</strong>{" "}
														{clearUnlock === "1" ? (
															<span style={{ color: "#27ae60", fontWeight: "600" }}>🔓 Access Granted</span>
														) : clearUnlock === "0" ? (
															<span style={{ color: "#e74c3c", fontWeight: "600" }}>🔒 Access Denied</span>
														) : (
															<span style={{ color: "#6c757d" }}>🔒 Encrypted</span>
														)}
													</div>
													{clearUnlock === undefined || clearUnlock === null ? (
														<button
															onClick={decryptLastUnlock}
															style={{ ...styles.button, ...styles.buttonSuccess, padding: "10px 20px" }}
														>
															🔓 Decrypt Access Result
														</button>
													) : null}
												</div>
											)}
										</div>
									</div>
								</div>
							</div>
						)}

						{activeView === "admin" && (
							<div>
								{owner && address && owner.toLowerCase() === address.toLowerCase() ? (
									<div style={styles.adminPanel}>
										<h2 style={{ ...styles.cardTitle, borderBottom: "2px solid #f57c00" }}>🔧 Admin Panel - Create/Edit Questions</h2>
										<p style={{ fontSize: "14px", color: "#856404", marginBottom: "20px", lineHeight: "1.5" }}>
											Create new questions or update existing ones. The correct answer and point values are encrypted before being stored on the blockchain.
										</p>

										<div style={{ marginBottom: "24px", display: "flex", gap: "12px", alignItems: "center" }}>
											<label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
												<input
													type="checkbox"
													checked={useSimpleMode}
													onChange={(e) => setUseSimpleMode(e.target.checked)}
													style={{ width: "18px", height: "18px", cursor: "pointer" }}
												/>
												<span style={{ fontSize: "14px", fontWeight: "500" }}>
													Simple Mode (Enter complete question text with options)
												</span>
											</label>
										</div>

										<div style={{ display: "grid", gap: "16px", gridTemplateColumns: "1fr 1fr" }}>
											<label style={styles.label}>
												Question ID
												<input
													type="number"
													value={adminQId}
													onChange={(e) => setAdminQId(Number(e.target.value))}
													style={styles.input}
													placeholder="e.g., 0, 1, 2..."
												/>
											</label>
											<label style={styles.label}>
												Points Reward
												<input
													type="number"
													min={0}
													value={adminPoints}
													onChange={(e) => setAdminPoints(Number(e.target.value))}
													style={styles.input}
													placeholder="Points for correct answer"
												/>
											</label>
										</div>

										{useSimpleMode ? (
											<label style={styles.label}>
												Complete Question Text (with options)
												<textarea
													value={adminQuestionText}
													onChange={(e) => setAdminQuestionText(e.target.value)}
													style={{ ...styles.input, minHeight: "150px", fontFamily: "inherit", resize: "vertical" }}
													placeholder="Enter the complete question including all options&#10;Example:&#10;What is 2+2?&#10;A) 3&#10;B) 4&#10;C) 5&#10;D) 6"
												/>
											</label>
										) : (
											<>
												<label style={styles.label}>
													Question Text
													<textarea
														value={adminQuestionText}
														onChange={(e) => setAdminQuestionText(e.target.value)}
														style={{ ...styles.input, minHeight: "80px", fontFamily: "inherit", resize: "vertical" }}
														placeholder="Enter the main question text (options will be added automatically)"
													/>
												</label>

												<div style={{ display: "grid", gap: "12px", gridTemplateColumns: "1fr 1fr" }}>
													<label style={styles.label}>
														Option A
														<input
															type="text"
															value={adminOptionA}
															onChange={(e) => setAdminOptionA(e.target.value)}
															style={styles.input}
															placeholder="Enter option A"
														/>
													</label>
													<label style={styles.label}>
														Option B
														<input
															type="text"
															value={adminOptionB}
															onChange={(e) => setAdminOptionB(e.target.value)}
															style={styles.input}
															placeholder="Enter option B"
														/>
													</label>
													<label style={styles.label}>
														Option C
														<input
															type="text"
															value={adminOptionC}
															onChange={(e) => setAdminOptionC(e.target.value)}
															style={styles.input}
															placeholder="Enter option C"
														/>
													</label>
													<label style={styles.label}>
														Option D
														<input
															type="text"
															value={adminOptionD}
															onChange={(e) => setAdminOptionD(e.target.value)}
															style={styles.input}
															placeholder="Enter option D"
														/>
													</label>
												</div>
											</>
										)}

										<div style={{ marginTop: "8px" }}>
											<label style={{ ...styles.label, marginBottom: "12px" }}>Correct Answer</label>
											<div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
												{[
													{ value: 0, label: "A" },
													{ value: 1, label: "B" },
													{ value: 2, label: "C" },
													{ value: 3, label: "D" },
												].map((option) => (
													<label
														key={option.value}
														style={{
															display: "flex",
															alignItems: "center",
															gap: "8px",
															padding: "12px 20px",
															borderRadius: "8px",
															border: `2px solid ${adminCorrect === option.value ? "#3498db" : "#dee2e6"}`,
															background: adminCorrect === option.value ? "#e8f4f8" : "#ffffff",
															cursor: "pointer",
															transition: "all 0.2s",
															fontWeight: "500",
															fontSize: "16px",
														}}
													>
														<input
															type="radio"
															name="correctAnswer"
															value={option.value}
															checked={adminCorrect === option.value}
															onChange={(e) => setAdminCorrect(Number(e.target.value))}
															style={{ width: "20px", height: "20px", cursor: "pointer" }}
														/>
														<span>Option {option.label}</span>
													</label>
												))}
											</div>
										</div>

										{!useSimpleMode && adminQuestionText && adminOptionA && adminOptionB && adminOptionC && adminOptionD && (
											<div style={{ marginTop: "24px" }}>
												<h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px", color: "#495057" }}>
													📋 Preview
												</h3>
												<div
													style={{
														...styles.questionBox,
														whiteSpace: "pre-wrap",
														alignItems: "flex-start",
														fontSize: "15px",
													}}
												>
													{`${adminQuestionText.trim()}\n\nA) ${adminOptionA.trim()}\nB) ${adminOptionB.trim()}\nC) ${adminOptionC.trim()}\nD) ${adminOptionD.trim()}`}
												</div>
												<div style={{ fontSize: "13px", color: "#6c757d", marginTop: "8px" }}>
													✓ Correct answer: Option {["A", "B", "C", "D"][adminCorrect]} • Reward: {adminPoints}{" "}
													{adminPoints === 1 ? "point" : "points"}
												</div>
											</div>
										)}

										<button
											onClick={upsertQuestion}
											style={{
												...styles.button,
												...styles.buttonSuccess,
												marginTop: "24px",
												padding: "14px 32px",
												fontSize: "16px",
												fontWeight: "600",
											}}
										>
											📤 Publish Question
										</button>
									</div>
								) : (
									<div style={styles.card}>
										<h2 style={styles.cardTitle}>🔧 Admin</h2>
										<p style={{ fontSize: "14px", color: "#6c757d" }}>Admin access required. Only the contract owner can manage questions.</p>
									</div>
								)}
							</div>
						)}
					</div>
				</div>
			</main>
		</div>
	);
}


