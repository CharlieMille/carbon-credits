"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

import { CarbonCreditsABI } from "@/abi/CarbonCreditsABI";
import { CarbonCreditsAddresses } from "@/abi/CarbonCreditsAddresses";

export type ClearValueType = { handle: string; clear: string | bigint | boolean };

type ContractInfo = {
  abi: typeof CarbonCreditsABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getByChainId(chainId: number | undefined): ContractInfo {
  if (!chainId) {
    return { abi: CarbonCreditsABI.abi };
  }
  const entry = CarbonCreditsAddresses[chainId.toString() as keyof typeof CarbonCreditsAddresses];
  if (!("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: CarbonCreditsABI.abi, chainId };
  }
  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: CarbonCreditsABI.abi,
  };
}

export const useCarbonCredits = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<(ethersSigner: ethers.JsonRpcSigner | undefined) => boolean>;
}) => {
  const { instance, fhevmDecryptionSignatureStorage, chainId, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner } = parameters;

  const [totalHandle, setTotalHandle] = useState<string | undefined>(undefined);
  const [totalClear, setTotalClear] = useState<ClearValueType | undefined>(undefined);
  const [entriesLength, setEntriesLength] = useState<number | undefined>(undefined);
  const [lastEntryHandle, setLastEntryHandle] = useState<string | undefined>(undefined);
  const [lastEntryClear, setLastEntryClear] = useState<ClearValueType | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const ccRef = useRef<ContractInfo | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isAddingRef = useRef<boolean>(isAdding);

  const isTotalDecrypted = totalHandle && totalHandle === totalClear?.handle;
  const isLastEntryDecrypted = lastEntryHandle && lastEntryHandle === lastEntryClear?.handle;

  const cc = useMemo(() => {
    const c = getByChainId(chainId);
    ccRef.current = c;
    if (typeof chainId === "number" && !c.address) {
      setMessage(`CarbonCredits is not deployed on chainId=${chainId}.`);
    } else {
      setMessage("");
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!cc) return undefined;
    return Boolean(cc.address) && cc.address !== ethers.ZeroAddress;
  }, [cc]);

  const canRefreshTotal = useMemo(() => cc.address && ethersReadonlyProvider && !isRefreshing, [cc.address, ethersReadonlyProvider, isRefreshing]);

  const refreshTotalHandle = useCallback(() => {
    if (isRefreshingRef.current) return;
    if (!ccRef.current || !ccRef.current?.chainId || !ccRef.current?.address || !ethersReadonlyProvider) {
      setTotalHandle(undefined);
      return;
    }
    isRefreshingRef.current = true; setIsRefreshing(true);
    const thisChainId = ccRef.current.chainId;
    const thisAddress = ccRef.current.address!;
    const ro = new ethers.Contract(thisAddress, ccRef.current.abi, ethersReadonlyProvider);
    Promise.all([
      ro.getEncryptedTotal(ethersSigner!.address),
      ro.getEntriesLength(ethersSigner!.address)
    ])
      .then(([total, len]: [string, bigint]) => {
        if (sameChain.current(thisChainId) && thisAddress === ccRef.current?.address) {
          setTotalHandle(total);
          setEntriesLength(Number(len));
        }
      })
      .finally(() => { isRefreshingRef.current = false; setIsRefreshing(false); });
  }, [ethersReadonlyProvider, sameChain, ethersSigner?.address]);

  useEffect(() => { refreshTotalHandle(); }, [refreshTotalHandle]);

  const canDecryptTotal = useMemo(() => cc.address && instance && ethersSigner && !isRefreshing && !isDecrypting && totalHandle && totalHandle !== ethers.ZeroHash && totalHandle !== totalClear?.handle, [cc.address, instance, ethersSigner, isRefreshing, isDecrypting, totalHandle, totalClear]);

  const decryptTotal = useCallback(() => {
    if (isRefreshingRef.current || isDecryptingRef.current) return;
    if (!cc.address || !instance || !ethersSigner) return;
    if (!totalHandle) { setTotalClear(undefined); return; }
    if (totalHandle === ethers.ZeroHash) { setTotalClear({ handle: totalHandle, clear: BigInt(0) }); return; }
    const thisChainId = chainId; const thisAddress = cc.address; const thisHandle = totalHandle; const thisSigner = ethersSigner;
    isDecryptingRef.current = true; setIsDecrypting(true); setMessage("Start decrypt total");
    const run = async () => {
      const isStale = () => thisAddress !== ccRef.current?.address || !sameChain.current(thisChainId) || !sameSigner.current(thisSigner);
      try {
        const sig = await FhevmDecryptionSignature.loadOrSign(instance, [cc.address as `0x${string}`], ethersSigner, fhevmDecryptionSignatureStorage);
        if (!sig) { setMessage("Unable to build FHEVM decryption signature"); return; }
        if (isStale()) { setMessage("Ignore FHEVM decryption"); return; }
        const res = await instance.userDecrypt(
          [{ handle: thisHandle, contractAddress: thisAddress }],
          sig.privateKey, sig.publicKey, sig.signature, sig.contractAddresses, sig.userAddress, sig.startTimestamp, sig.durationDays
        );
        if (isStale()) { setMessage("Ignore FHEVM decryption"); return; }
        setTotalClear({ handle: thisHandle, clear: res[thisHandle] });
      } finally { isDecryptingRef.current = false; setIsDecrypting(false); }
    };
    run();
  }, [fhevmDecryptionSignatureStorage, ethersSigner, cc.address, instance, totalHandle, chainId, sameChain, sameSigner]);

  const canAddActivity = useMemo(() => cc.address && instance && ethersSigner && !isRefreshing && !isAdding, [cc.address, instance, ethersSigner, isRefreshing, isAdding]);

  const addActivity = useCallback((points: number, activityType: string, metadata: string) => {
    if (isRefreshingRef.current || isAddingRef.current) return;
    if (!cc.address || !instance || !ethersSigner || points <= 0) return;
    const thisChainId = chainId; const thisAddress = cc.address; const thisSigner = ethersSigner; const ro = new ethers.Contract(thisAddress, cc.abi, thisSigner);
    isAddingRef.current = true; setIsAdding(true); setMessage("Start addActivity...");
    const run = async () => {
      const isStale = () => thisAddress !== ccRef.current?.address || !sameChain.current(thisChainId) || !sameSigner.current(thisSigner);
      try {
        await new Promise((r) => setTimeout(r, 100));
        const input = instance.createEncryptedInput(thisAddress, thisSigner.address);
        input.add32(points);
        const enc = await input.encrypt();
        if (isStale()) { setMessage("Ignore addActivity"); return; }
        const tx: ethers.TransactionResponse = await ro.addActivity(enc.handles[0], enc.inputProof, activityType, metadata);
        const receipt = await tx.wait();
        setMessage(`addActivity status=${receipt?.status}`);
        if (isStale()) { setMessage("Ignore addActivity"); return; }
        refreshTotalHandle();
        refreshLastEntryHandle();
      } catch {
        setMessage("addActivity failed");
      } finally { isAddingRef.current = false; setIsAdding(false); }
    };
    run();
  }, [cc.address, cc.abi, instance, ethersSigner, chainId, sameChain, sameSigner, refreshTotalHandle]);

  const canRefreshLastEntry = useMemo(() => cc.address && ethersReadonlyProvider && !isRefreshing && (entriesLength ?? 0) > 0, [cc.address, ethersReadonlyProvider, isRefreshing, entriesLength]);

  const refreshLastEntryHandle = useCallback(() => {
    if (isRefreshingRef.current) return;
    if (!ccRef.current || !ccRef.current?.chainId || !ccRef.current?.address || !ethersReadonlyProvider || (entriesLength ?? 0) === 0) {
      setLastEntryHandle(undefined); return;
    }
    isRefreshingRef.current = true; setIsRefreshing(true);
    const thisChainId = ccRef.current.chainId; const thisAddress = ccRef.current.address!; const ro = new ethers.Contract(thisAddress, ccRef.current.abi, ethersReadonlyProvider);
    const lastIndex = Math.max(0, (entriesLength ?? 1) - 1);
    ro.getEncryptedEntry(ethersSigner?.address ?? ethers.ZeroAddress, lastIndex)
      .then((h: string) => { if (sameChain.current(thisChainId) && thisAddress === ccRef.current?.address) { setLastEntryHandle(h); } })
      .finally(() => { isRefreshingRef.current = false; setIsRefreshing(false); });
  }, [ethersReadonlyProvider, sameChain, ethersSigner?.address, entriesLength]);

  const canDecryptLastEntry = useMemo(() => cc.address && instance && ethersSigner && !isRefreshing && !isDecrypting && lastEntryHandle && lastEntryHandle !== ethers.ZeroHash && lastEntryHandle !== lastEntryClear?.handle, [cc.address, instance, ethersSigner, isRefreshing, isDecrypting, lastEntryHandle, lastEntryClear]);

  const decryptLastEntry = useCallback(() => {
    if (isRefreshingRef.current || isDecryptingRef.current) return;
    if (!cc.address || !instance || !ethersSigner) return;
    if (!lastEntryHandle) { setLastEntryClear(undefined); return; }
    if (lastEntryHandle === ethers.ZeroHash) { setLastEntryClear({ handle: lastEntryHandle, clear: BigInt(0) }); return; }
    const thisChainId = chainId; const thisAddress = cc.address; const thisHandle = lastEntryHandle; const thisSigner = ethersSigner;
    isDecryptingRef.current = true; setIsDecrypting(true); setMessage("Start decrypt last entry");
    const run = async () => {
      const isStale = () => thisAddress !== ccRef.current?.address || !sameChain.current(thisChainId) || !sameSigner.current(thisSigner);
      try {
        const sig = await FhevmDecryptionSignature.loadOrSign(instance, [cc.address as `0x${string}`], ethersSigner, fhevmDecryptionSignatureStorage);
        if (!sig) { setMessage("Unable to build FHEVM decryption signature"); return; }
        if (isStale()) { setMessage("Ignore FHEVM decryption"); return; }
        const res = await instance.userDecrypt(
          [{ handle: thisHandle, contractAddress: thisAddress }],
          sig.privateKey, sig.publicKey, sig.signature, sig.contractAddresses, sig.userAddress, sig.startTimestamp, sig.durationDays
        );
        if (isStale()) { setMessage("Ignore FHEVM decryption"); return; }
        setLastEntryClear({ handle: thisHandle, clear: res[thisHandle] });
      } finally { isDecryptingRef.current = false; setIsDecrypting(false); }
    };
    run();
  }, [fhevmDecryptionSignatureStorage, ethersSigner, cc.address, instance, lastEntryHandle, chainId, sameChain, sameSigner]);

  return {
    contractAddress: cc.address,
    message,
    isDeployed,
    // total
    totalHandle,
    totalClear: totalClear?.clear,
    isTotalDecrypted,
    canRefreshTotal,
    canDecryptTotal,
    refreshTotalHandle,
    decryptTotal,
    // add activity
    canAddActivity,
    addActivity,
    // last entry
    entriesLength,
    lastEntryHandle,
    lastEntryClear: lastEntryClear?.clear,
    isLastEntryDecrypted,
    canRefreshLastEntry,
    canDecryptLastEntry,
    refreshLastEntryHandle,
    decryptLastEntry,
  };
};


