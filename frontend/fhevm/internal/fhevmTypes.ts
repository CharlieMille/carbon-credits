import type { FhevmInstance } from "@zama-fhe/relayer-sdk/bundle";

export type FhevmRelayerSDKType = {
  initSDK: (options?: FhevmInitSDKOptions) => Promise<boolean>;
  createInstance: (config: unknown) => Promise<FhevmInstance>;
  SepoliaConfig: Record<string, unknown> & { aclContractAddress: `0x${string}` };
  __initialized__?: boolean;
};

export type FhevmWindowType = {
  relayerSDK: FhevmRelayerSDKType;
};

export type FhevmInitSDKOptions = Record<string, unknown> | undefined;
export type FhevmLoadSDKType = () => Promise<void>;


