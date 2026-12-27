/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CHAIN_ID?: string;
  readonly VITE_RPC_URL?: string;
  readonly VITE_REFERRAL_CONTRACT?: string;
  readonly VITE_TOKEN_CONTRACT?: string;
  readonly VITE_NFT_CONTRACT?: string;
  readonly VITE_UPDATES_CONTRACT?: string;
}
