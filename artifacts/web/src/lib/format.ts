export function formatPrice(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(n)) return "-";
  if (n === 0) return "0";

  const abs = Math.abs(n);

  if (abs >= 1_000_000) {
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (abs >= 1000) {
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }
  if (abs >= 1) {
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  }
  if (abs >= 0.01) {
    return n.toFixed(6);
  }
  if (abs >= 0.0001) {
    return n.toFixed(8);
  }

  const str = n.toFixed(20);
  const match = str.match(/^-?0\.(0*)([1-9]\d{0,5})/);
  if (match) {
    const zeros = match[1]?.length ?? 0;
    const sig = match[2] ?? "";
    return `0.${"0".repeat(zeros)}${sig}`;
  }
  return n.toPrecision(4);
}

export function formatVolume(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(n) || n === 0) return "$0";

  if (n >= 1_000_000_000) {
    return `$${(n / 1_000_000_000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}B`;
  }
  if (n >= 1_000_000) {
    return `$${(n / 1_000_000).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M`;
  }
  if (n >= 1_000) {
    return `$${(n / 1_000).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}K`;
  }
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatChange(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "0.00%";
  const n = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(n)) return "0.00%";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}
