"use client";

import { useMemo, useState } from "react";
import { ethers } from "ethers";
import { MetaMaskProvider } from "@/hooks/metamask/useMetaMaskProvider";
import { MetaMaskEthersSignerProvider, useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { GenericStringInMemoryStorage } from "@/fhevm/GenericStringStorage";
import { useCarbonCredits } from "@/hooks/useCarbonCredits";

function AppInner() {
  const { provider, chainId, isConnected, connect, ethersSigner, ethersReadonlyProvider, sameChain, sameSigner, initialMockChains } = useMetaMaskEthersSigner();
  const { instance, status, error } = useFhevm({ provider, chainId, enabled: true, initialMockChains });
  const storage = useMemo(() => new GenericStringInMemoryStorage(), []);

  const cc = useCarbonCredits({
    instance,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    chainId,
    fhevmDecryptionSignatureStorage: storage,
  });

  const [points, setPoints] = useState<string>("");
  const [activityType, setActivityType] = useState<string>("");
  const [metadata, setMetadata] = useState<string>("");

  const handleAddActivity = () => {
    const pointsNum = Number(points || "0");
    const atype = activityType || "WALK";
    const ameta = metadata || "";
    cc.addActivity(pointsNum, atype, ameta);
    setPoints("");
    setActivityType("");
    setMetadata("");
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card card-hover max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full mx-auto flex items-center justify-center">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Carbon Credits DApp</h1>
            <p className="text-gray-600">Secure carbon credit tracking with FHEVM technology</p>
          </div>
          <button className="btn-primary w-full" onClick={connect}>
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M22.5 7.3l-6.3-6.3c-.5-.5-1.2-.5-1.7 0L3.8 11.7c-.5.5-.5 1.2 0 1.7l6.3 6.3c.5.5 1.2.5 1.7 0L22.5 9c.5-.5.5-1.2 0-1.7z"/>
            </svg>
            Connect MetaMask Wallet
          </button>
        </div>
      </div>
    );
  }

  const statusColor = status === "ready" ? "success" : status === "error" ? "warning" : "info";
  const StatusBadge = ({ label, value, colorClass = "text-gray-700" }: { label: string; value: string; colorClass?: string }) => (
    <div className="flex justify-between items-center py-2">
      <span className="text-sm text-gray-500">{label}</span>
      <span className={`text-sm font-mono ${colorClass} truncate ml-2 max-w-[200px]`}>{value}</span>
    </div>
  );

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-600 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Carbon Credits DApp</h1>
                <p className="text-sm text-gray-500">Encrypted carbon credit management</p>
              </div>
            </div>
            <span className={`badge badge-${statusColor}`}>
              {status === "ready" ? "🟢" : status === "error" ? "🟡" : "🔵"} {status}
            </span>
          </div>
      </div>

        {/* Connection Info */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card card-hover">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Network Status
            </h2>
            <div className="space-y-2 divide-y divide-gray-100">
              <StatusBadge label="Chain ID" value={String(chainId)} colorClass="text-green-700 font-semibold" />
              <StatusBadge label="Wallet Address" value={ethersSigner ? `${ethersSigner.address.slice(0, 6)}...${ethersSigner.address.slice(-4)}` : "N/A"} />
              <StatusBadge label="FHEVM Status" value={status} colorClass={status === "ready" ? "text-green-600" : "text-yellow-600"} />
            </div>
            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-xs text-red-700">{error.message}</p>
              </div>
            )}
      </div>

          <div className="card card-hover">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Contract Information
            </h2>
            <div className="space-y-2 divide-y divide-gray-100">
              <StatusBadge 
                label="Contract Address" 
                value={cc.contractAddress
                  ? `${cc.contractAddress.slice(0, 6)}...${cc.contractAddress.slice(-4)}`
                  : (typeof chainId === "number" ? "Not deployed on this network" : "-")}
                colorClass={cc.contractAddress ? "text-green-700 font-semibold" : "text-gray-400"}
              />
            </div>
          </div>
      </div>

        {/* Total Management */}
        <div className="card card-hover">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Total Carbon Credits
          </h2>
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <div className="p-3 bg-white/70 rounded-lg border border-gray-100">
              <p className="text-sm text-gray-500 mb-1">Encrypted Total</p>
              <p className="text-sm font-mono text-gray-700 truncate">{cc.totalHandle ? `${cc.totalHandle.slice(0, 10)}...` : "-"}</p>
            </div>
            <div className="p-3 bg-white/70 rounded-lg border border-gray-100">
              <p className="text-sm text-gray-500 mb-1">Decrypted Total</p>
              <p className="text-2xl font-bold text-green-700">{cc.isTotalDecrypted ? String(cc.totalClear) : "Not decrypted"}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="btn-secondary" disabled={!cc.canRefreshTotal} onClick={cc.refreshTotalHandle}>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh Total
            </button>
            <button className="btn-primary" disabled={!cc.canDecryptTotal} onClick={cc.decryptTotal}>
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
              </svg>
              Decrypt Total
            </button>
          </div>
      </div>

        {/* Add Activity */}
        <div className="card card-hover">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add New Activity
          </h2>
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Points (uint32)</label>
              <input 
                className="input-field" 
                placeholder="Enter points" 
                type="number" 
                min={0}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Activity Type</label>
              <input 
                className="input-field" 
                placeholder="e.g., WALK, CYCLE, PLANT" 
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Metadata</label>
              <input 
                className="input-field" 
                placeholder="Additional info" 
                value={metadata}
                onChange={(e) => setMetadata(e.target.value)}
              />
            </div>
          </div>
          <button 
            className="btn-primary w-full md:w-auto"
            disabled={!cc.canAddActivity}
            onClick={handleAddActivity}
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Activity
          </button>
        </div>

        {/* My Entries */}
        <div className="card card-hover">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            My Activity Entries
          </h2>
          <div className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl">
              <div>
                <p className="text-sm text-gray-500 mb-1">Total Entries</p>
                <p className="text-2xl font-bold text-green-700">{cc.entriesLength ?? 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Last Entry Handle</p>
                <p className="text-sm font-mono text-gray-700 truncate">{cc.lastEntryHandle ? `${cc.lastEntryHandle.slice(0, 12)}...` : "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Last Entry Value</p>
                <p className="text-2xl font-bold text-green-700">{cc.isLastEntryDecrypted ? String(cc.lastEntryClear) : "Not decrypted"}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button className="btn-secondary" disabled={!cc.canRefreshLastEntry} onClick={cc.refreshLastEntryHandle}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh Last Entry
              </button>
              <button className="btn-primary" disabled={!cc.canDecryptLastEntry} onClick={cc.decryptLastEntry}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                Decrypt Last Entry
              </button>
            </div>
        </div>
      </div>

        {/* Status Message */}
        {cc.message && (
          <div className="card bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-blue-600 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="font-semibold text-blue-900 mb-1">Status Update</h3>
                <p className="text-sm text-blue-700">{cc.message}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  const initialMockChains = { 31337: "http://localhost:8545" } as const;
  return (
    <MetaMaskProvider>
      <MetaMaskEthersSignerProvider initialMockChains={initialMockChains}>
        <AppInner />
      </MetaMaskEthersSignerProvider>
    </MetaMaskProvider>
  );
}
