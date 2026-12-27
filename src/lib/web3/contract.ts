import { createPublicClient, createWalletClient, custom, http, numberToHex } from 'viem';
import { CHAIN, REWARD_TOKEN_ADDRESS, RPC_URL } from './config';

export const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });

export function getProvider() {
  if (!window.ethereum) throw new Error('No wallet found in this browser.');
  return window.ethereum;
}

export function getWalletClient() {
  return createWalletClient({ chain: CHAIN, transport: custom(getProvider()) });
}

/** Puts the wallet on the right network, adding the network first if the wallet has never seen it. */
export async function switchChain() {
  const provider = getProvider();
  const chainId = numberToHex(CHAIN.id);
  try {
    await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
  } catch (error) {
    if ((error as { code?: number }).code !== 4902) throw error;
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId,
        chainName: CHAIN.name,
        nativeCurrency: CHAIN.nativeCurrency,
        rpcUrls: [RPC_URL],
        blockExplorerUrls: CHAIN.blockExplorers ? [CHAIN.blockExplorers.default.url] : undefined,
      }],
    });
  }
}

export async function connect() {
  const [address] = await getWalletClient().requestAddresses();
  await switchChain();
  return address;
}

export function addTokenToWallet() {
  return getProvider().request({
    method: 'wallet_watchAsset',
    params: { type: 'ERC20', options: { address: REWARD_TOKEN_ADDRESS, symbol: 'REF', decimals: 18 } },
  });
}
