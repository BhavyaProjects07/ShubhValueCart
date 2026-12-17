"use client"

import axios from "axios"
import { useImagePreview } from "@/lib/useImagePreview"
import Image from "next/image"
import { useState, useEffect } from "react"
import { toast } from "react-hot-toast"
import { useSearchParams, useRouter } from "next/navigation"

function ProductPhoto({ image, slot, onChange, onRemove }) {
  const preview = useImagePreview(image);
  return (
    <div className="w-20 text-center">
      <label className="cursor-pointer">
      <Image src={preview || "/placeholder.svg"} width={80} height={80}
        className="h-20 w-20 rounded border object-contain" alt={"Product photo " + slot} />
      <input type="file" accept="image/*" className="sr-only" aria-label={"Product photo " + slot}
        onChange={event => { onChange(slot, event.target.files[0]); event.target.value = ""; }} />
      </label>
      {image && <button type="button" onClick={() => onRemove(slot)} aria-label={"Remove product photo " + slot}
        className="mt-1 text-xs text-red-700">Remove</button>}
    </div>
  );
}

export default function StoreAddProduct() {
  const router = useRouter()
  /* ---------------- SIZE STATES ---------------- */
  const [enableSizes, setEnableSizes] = useState(false)

  const [sizes, setSizes] = useState({
    XS: false,
    S: false,
    M: false,
    L: false,
    XL: false,
    XXL: false,
    "UK-5": false,
    "UK-6": false,
    "UK-7": false,
    "UK-8": false,
    "UK-9": false,
    "UK-10": false,
    "UK-11": false,
  })

  /* ---------------- CATEGORY SYSTEM ---------------- */

  const [categories, setCategories] = useState([])

  /* ---------------- PRODUCT STATE ---------------- */

  const searchParams = useSearchParams()
  const editProductId = searchParams.get("edit")
  const isEditMode = !!editProductId

  const [images, setImages] = useState({ 1: null, 2: null, 3: null, 4: null })

  const [productInfo, setProductInfo] = useState({
    itemCode: "",
    stock: 0,
    name: "",
    description: "",
    mrp: 0,
    price: 0,
    category: "",
  })

  const [loading, setLoading] = useState(false)
  const [aiUsed, setAiUsed] = useState(false)

  /* ---------------- FETCH CATEGORIES ---------------- */

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await axios.get("/api/categories")

        if (!data?.categories) {
          throw new Error("No categories from API")
        }

        setCategories(data.categories)
      } catch (err) {
        console.error("Category API failed → using fallback")

        setCategories([
          "Food & Grocery",
          "Staples & Cooking",
          "Personal Care",
          "Home & Cleaning",
          "Baby Care",
          "Toys & Kids",
          "Household Essentials",
          "Stationery",
          "Electronics",
          "Fashion",
        ])
      }
    }

    fetchCategories()
  }, [])

  /* ---------------- HANDLERS ---------------- */

  const onChangeHandler = (e) => {
    setProductInfo({ ...productInfo, [e.target.name]: e.target.value })
  }

  const handleImageUpload = async (key, file) => {
    if (!file) return
    setImages(prev => ({ ...prev, [key]: file }))

    if (key == "1" && !isEditMode && !aiUsed) {
      const reader = new FileReader()
      reader.readAsDataURL(file)

      reader.onloadend = async () => {
        try {
          const base64String = reader.result.split(",")[1]

          await toast.promise(
            axios.post(
              "/api/store/ai",
              {
                base64Image: base64String,
                mimeType: file.type,
              }
            ),
            {
              loading: "Analyzing Image with AI...",
              success: (res) => {
                if (res.data?.name && res.data?.description) {
                  setProductInfo(prev => ({
                    ...prev,
                    name: res.data.name,
                    description: res.data.description,
                  }))
                  setAiUsed(true)
                  return "AI filled product info"
                }
                return "AI could not analyze image"
              },
              error: err => err?.response?.data?.error || err.message,
            }
          )
        } catch (err) {
          console.error(err)
        }
      }
    }
  }

  /* ---------------- SUBMIT ---------------- */

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    try {
      setLoading(true)

      const formData = new FormData()

      Object.entries(productInfo).forEach(([key, value]) => formData.append(key, value))

      Object.keys(images).forEach((key) => {
        if (images[key]) {
          formData.append("images", images[key])
        }
      })

      if (isEditMode) formData.append("replaceImages", "true")
      formData.append("hasSizes", enableSizes)
      formData.append("sizes", JSON.stringify(sizes))

      const endpoint = isEditMode
        ? `/api/store/product/${editProductId}`
        : "/api/store/product"

      const method = isEditMode ? "put" : "post"

      const promise = axios[method](endpoint, formData)

      await toast.promise(promise, {
        loading: "Saving Product...",
        success: isEditMode ? "Product updated successfully" : "Product added successfully",
        error: err => err.response?.data?.error || "Failed to save product",
      })

      router.push("/store/manage-product")
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  /* ---------------- EDIT PREFILL ---------------- */

  useEffect(() => {
    if (!isEditMode) return

    const fetchProduct = async () => {
      try {
        const { data } = await axios.get(
          `/api/store/product/${editProductId}`
        )

        const product = data.product

        setProductInfo({
          itemCode: product.itemCode,
          name: product.name,
          description: product.description,
          mrp: product.mrp,
          price: product.price,
          category: product.category,
        })

        setEnableSizes(product.hasSizes || false)
        if (product.sizes) setSizes(product.sizes)

        setImages(
          product.images.reduce((acc, url, i) => {
            acc[i + 1] = ["/placeholder.png", "/placeholder.svg"].includes(url) ? null : url
            return acc
          }, { 1: null, 2: null, 3: null, 4: null })
        )
      } catch {
        toast.error("Failed to load product")
      }
    }

    fetchProduct()
  }, [editProductId])

  /* ---------------- UI ---------------- */

  return (
    <form onSubmit={onSubmitHandler}>
      <h1 className="text-2xl mb-8">
        {isEditMode ? "Update" : "Add New"}{" "}
        <span className="text-[#6b5d52] font-medium">Product</span>
      </h1>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex-1 max-w-xl">
          <p>Product Images</p>

          <div className="flex flex-wrap gap-3 mt-4">
            {Object.keys(images).map((key) => (
              <ProductPhoto key={key} slot={key} image={images[key]} onChange={handleImageUpload}
                onRemove={slot => setImages(prev => ({ ...prev, [slot]: null }))} />
            ))}
          </div>

          <label className="mt-4 block">Item code
            <input name="itemCode" value={productInfo.itemCode} onChange={onChangeHandler}
              required disabled={isEditMode} className="block w-full rounded border p-2" />
          </label>
          {!isEditMode && <label className="mt-4 block">Stock quantity
            <input type="number" name="stock" min="0" step="1" value={productInfo.stock}
              onChange={onChangeHandler} className="block w-full rounded border p-2" />
          </label>}

          <input
            type="text"
            name="name"
            value={productInfo.name}
            onChange={onChangeHandler}
            placeholder="Product Name"
            className="w-full p-2 my-4 border rounded"
            required
          />

          <textarea
            name="description"
            value={productInfo.description}
            onChange={onChangeHandler}
            placeholder="Description"
            className="w-full p-2 border rounded"
            required
          />

          <div className="flex gap-4 my-4">
            <input
              type="number"
              name="mrp"
              value={productInfo.mrp}
              onChange={onChangeHandler}
              placeholder="MRP"
              className="w-1/2 p-2 border rounded"
            />
            <input
              type="number"
              name="price"
              value={productInfo.price}
              onChange={onChangeHandler}
              placeholder="Price"
              className="w-1/2 p-2 border rounded"
            />
          </div>

          {/* ✅ FIXED CATEGORY DROPDOWN */}
          <select
            required
            value={productInfo.category}
            onChange={(e) =>
              setProductInfo({ ...productInfo, category: e.target.value })
            }
            className="w-full p-2 border rounded"
          >
            <option value="">Select Category</option>

            {productInfo.category && !categories.some(cat => (cat.name || cat) === productInfo.category) && (
              <option value={productInfo.category}>{productInfo.category}</option>
            )}
            {categories.map((cat) => (
              <option key={cat.slug || cat} value={cat.name || cat}>
                {cat.name || cat}
              </option>
            ))}
          </select>
        </div>

        <div className="w-[320px] border border-[#ede6dd] rounded-xl p-5 bg-white">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enableSizes}
              onChange={() => setEnableSizes(v => !v)}
            />
            Enable Size Parameters
          </label>

          {enableSizes && (
            <div className="grid grid-cols-3 gap-3 mt-5">
              {Object.keys(sizes).map(size => (
                <label
                  key={size}
                  className="flex items-center gap-2 border p-2 rounded cursor-pointer text-sm"
                >
                  <input
                    type="checkbox"
                    checked={sizes[size]}
                    onChange={() =>
                      setSizes(prev => ({
                        ...prev,
                        [size]: !prev[size],
                      }))
                    }
                  />
                  {size}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>


      

      <button
        disabled={loading}
        className="mt-6 px-6 py-2 bg-black text-white rounded disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Saving..." : isEditMode ? "Update" : "Add Product"}
      </button>
    </form>
  )
}