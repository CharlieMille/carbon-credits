import http from "http";

const url = "http://127.0.0.1:8545";
const req = http.request(url, { method: "POST" }, (res) => {
  process.exit(0);
});
req.on("error", () => process.exit(1));
req.end();


