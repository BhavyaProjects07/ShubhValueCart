"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { importOptions } from "@/lib/inventory/helpers";
import ExcelGuide from "./ExcelGuide";

const primary =
  "rounded-lg bg-green-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-45";

export default function InventoryWorkspace({ department }) {
  const clothing = department === "clothing";
  const [file, setFile] = useState(null);
  const [options, setOptions] = useState({ updateQty: true });
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [inventory, setInventory] = useState(null);
  const [listError, setListError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setInventory(null);
    setListError(false);
    axios
      .get("/api/store/inventory", {
        params: { department, search, page },
        signal: controller.signal,
      })
      .then(({ data }) => setInventory(data))
      .catch(() => {
        if (!controller.signal.aborted) setListError(true);
      });
    return () => controller.abort();
  }, [department, search, page, revision]);

  function resetPreview() {
    setPreview(null);
    setResult(null);
    setError("");
  }
  async function submit(commit) {
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    form.set("department", department);
    for (const [key] of importOptions) form.set(key, String(!!options[key]));
    if (commit) form.set("token", preview.token);
    try {
      const { data } = await axios.post(
        "/api/store/inventory/" + (commit ? "sync" : "preview"),
        form,
      );
      if (commit) {
        setResult(data.summary);
        setPreview(null);
        setPage(1);
        setRevision((v) => v + 1);
      } else {
        setPreview(data);
        setResult(null);
      }
    } catch (e) {
      setPreview(null);
      setError(e.response?.data?.error || "Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const counts = result || preview?.summary;
  return (
    <main className="mx-auto max-w-5xl space-y-5 pb-16 text-stone-900">
      <nav
        aria-label="Inventory departments"
        className="flex gap-4 text-sm font-semibold text-green-800"
      >
        <Link href="/store/inventory">General inventory</Link>
        <Link href="/store/inventory/clothing">Clothing inventory</Link>
      </nav>
      <h1 className="text-3xl font-bold">
        {clothing ? "Clothing inventory" : "Grocery & general inventory"}
      </h1>
      <ExcelGuide department={department} />
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-xl font-semibold">Import from Excel</h2>
        <p className="text-sm text-stone-600">
          Choose what to change in this department. Items absent from the file
          keep their current stock. Blank optional cells keep existing values.
        </p>
        <fieldset disabled={busy} className="space-y-4">
          <label className="block rounded-lg border border-dashed border-green-600 bg-green-50 p-4 text-sm font-medium">
            Inventory file
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="mt-2 block w-full"
              onChange={(e) => {
                setFile(e.target.files[0] || null);
                resetPreview();
              }}
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {importOptions.map(([key, label, help]) => (
              <label
                key={key}
                className="flex items-start gap-3 rounded-lg border border-stone-200 p-3"
              >
                <input
                  type="checkbox"
                  className="mt-1 accent-green-800"
                  checked={!!options[key]}
                  onChange={(e) => {
                    setOptions({ ...options, [key]: e.target.checked });
                    resetPreview();
                  }}
                />
                <span>
                  <b className="block text-sm">{label}</b>
                  <span className="text-xs text-stone-600">{help}</span>
                </span>
              </label>
            ))}
          </div>
          <button
            disabled={!file || !Object.values(options).some(Boolean)}
            className={primary}
            onClick={() => submit(false)}
          >
            Preview changes
          </button>
        </fieldset>
        {busy && <p role="status">Processing workbook…</p>}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        {counts && (
          <div role="status" className="rounded-lg bg-green-50 p-4">
            <h3 className="font-semibold">
              {result ? "Import completed" : "Preview"}
            </h3>
            <dl className="my-3 flex flex-wrap gap-5">
              {Object.entries(counts).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs capitalize">{k}</dt>
                  <dd className="font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            {preview && (
              <button
                className={primary}
                disabled={busy || !(counts.created + counts.updated)}
                onClick={() => submit(true)}
              >
                Apply changes
              </button>
            )}
          </div>
        )}
      </section>
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-xl font-semibold">Current stock</h2>
        <input
          type="search"
          aria-label="Search inventory"
          placeholder="Search by product or item code"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border p-2"
        />
        {listError ? (
          <p role="alert">
            Inventory could not be loaded.{" "}
            <button
              onClick={() => setRevision((v) => v + 1)}
              className="underline"
            >
              Retry
            </button>
          </p>
        ) : !inventory ? (
          <p>Loading inventory…</p>
        ) : (
          <>
            <p className="text-sm">{inventory.total} products</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    {["Product", "Item code", "Qty", "Price"].map((h) => (
                      <th key={h} className="p-2">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inventory.products.map((p) => (
                    <tr key={p.id} className="border-t border-stone-100">
                      <td className="p-2">{p.name}</td>
                      <td>{p.itemCode}</td>
                      <td>{p.stock}</td>
                      <td>₹{p.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {inventory.total > 20 && (
              <div className="flex gap-4">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Previous
                </button>
                <span>Page {page}</span>
                <button
                  disabled={page * 20 >= inventory.total}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
