// Uploads the two membership pictures and their metadata to IPFS through Pinata, and prints the
// addresses to give to setActiveBaseURI and setExpiredBaseURI.
import { readFile } from "node:fs/promises";
import "dotenv/config";

const { PINATA_JWT } = process.env;
if (!PINATA_JWT) throw new Error("Set PINATA_JWT in .env first.");

async function pin(path, init) {
  const response = await fetch(`https://api.pinata.cloud/pinning/${path}`, {
    method: "POST",
    ...init,
    headers: { Authorization: `Bearer ${PINATA_JWT}`, ...init.headers },
  });
  if (!response.ok) throw new Error(`Pinata answered ${response.status}: ${await response.text()}`);
  return `https://gateway.pinata.cloud/ipfs/${(await response.json()).IpfsHash}`;
}

for (const [status, file] of [["Active", "active.png"], ["Ended", "deactive.png"]]) {
  const form = new FormData();
  const png = await readFile(new URL(`../contracts/NFT-images/${file}`, import.meta.url));
  form.append("file", new Blob([png], { type: "image/png" }), file);
  const image = await pin("pinFileToIPFS", { body: form });
  const metadata = await pin("pinJSONToIPFS", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pinataContent: {
        name: "Trading Lab membership",
        description: "Held by one wallet. The picture changes when the membership ends.",
        image,
        attributes: [{ trait_type: "Status", value: status }],
      },
    }),
  });
  console.log(`${status}: ${metadata}`);
}
