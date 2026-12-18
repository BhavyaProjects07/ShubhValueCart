import { columns } from "@/lib/inventory/helpers";

export default function ExcelGuide({ department = "general" }) {
  const values =
    department === "clothing"
      ? [
          "TEE-001",
          "Cotton T-shirt",
          "Clothing",
          "T-shirts",
          12,
          399,
          499,
          250,
          "Green cotton T-shirt",
          "",
        ]
      : [
          "RICE-001",
          "Basmati rice 1 kg",
          "Staples & Cooking",
          "Rice",
          20,
          95,
          110,
          80,
          "Long-grain rice",
          "",
        ];
  const csv = [columns.map(([name]) => name), values]
    .map((row) => row.join(","))
    .join("\r\n");
  return (
    <details className="rounded-2xl border border-stone-200 bg-white p-5 text-stone-800">
      <summary className="cursor-pointer font-semibold">
        Excel upload format &amp; sample
      </summary>
      <p className="my-3 text-sm">
        Upload .xlsx, .xls or .csv with <strong>Item Code</strong> (or{" "}
        <strong>ItemCode</strong>) in the header row — columns can appear in
        any order and extra columns are ignored. Discount is calculated from
        MRP and selling price.
      </p>
      <dl className="divide-y divide-stone-100">
        {columns.map(([name, help]) => (
          <div
            key={name}
            className="grid gap-1 py-2 text-sm sm:grid-cols-[9rem_1fr]"
          >
            <dt className="font-semibold">{name}</dt>
            <dd>{help}</dd>
          </div>
        ))}
      </dl>
      <a
        className="mt-3 inline-block font-semibold text-green-800 underline"
        download={department + "-inventory-sample.csv"}
        href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
      >
        Download Excel-compatible sample
      </a>
    </details>
  );
}
