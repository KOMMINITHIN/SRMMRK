import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

const MAX_IMAGE_SIZE_MB = 5
const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Electronics' },
  { id: 2, name: 'Books' },
  { id: 3, name: 'Furniture' },
  { id: 4, name: 'Clothing' },
  { id: 5, name: 'Other' },
]

function withTimeout(promise, timeoutMs, timeoutMessage) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs)
    }),
  ])
}

async function uploadListingImage({ userId, file }) {
  const sanitizedName = file.name.replace(/\s+/g, '-').toLowerCase()
  const filePath = `${userId}/${Date.now()}-${sanitizedName}`

  const { error: uploadError } = await withTimeout(
    supabase.storage
      .from('listing-images')
      .upload(filePath, file, { upsert: false }),
    25000,
    'Image upload timed out. Please try a smaller image or better network.',
  )

  if (uploadError) {
    throw new Error(
      `Image upload failed: ${uploadError.message}. Ensure bucket "listing-images" exists and storage insert policy allows authenticated uploads.`,
    )
  }

  const { data: publicUrlData } = supabase.storage.from('listing-images').getPublicUrl(filePath)
  const imageUrl = publicUrlData?.publicUrl || null

  if (!imageUrl) {
    throw new Error('Image uploaded but public URL could not be generated. Ensure bucket is public.')
  }

  return imageUrl
}

export default function CreateListingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [categoryOptions, setCategoryOptions] = useState(DEFAULT_CATEGORIES)
  const [categoriesLoading, setCategoriesLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitStage, setSubmitStage] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    listing_type: 'sell',
    category_id: String(DEFAULT_CATEGORIES[0].id),
  })
  const [file, setFile] = useState(null)

  useEffect(() => {
    const loadCategories = async () => {
      setCategoriesLoading(true)
      try {
        const { data, error: categoriesError } = await supabase
          .from('categories')
          .select('id, name')
          .order('name', { ascending: true })

        if (categoriesError) {
          throw new Error(categoriesError.message)
        }

        const options = (data || []).filter((row) => row.id && row.name)
        if (options.length) {
          setCategoryOptions(options)
          setForm((prev) => ({ ...prev, category_id: String(options[0].id) }))
        }
      } catch {
        setCategoryOptions(DEFAULT_CATEGORIES)
        setForm((prev) => ({ ...prev, category_id: String(DEFAULT_CATEGORIES[0].id) }))
      } finally {
        setCategoriesLoading(false)
      }
    }

    loadCategories()
  }, [])

  const onChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setSubmitStage('Preparing listing...')
    setError('')

    try {
      if (!form.category_id) {
        throw new Error('Please select a valid category.')
      }

      if (file) {
        const maxImageBytes = MAX_IMAGE_SIZE_MB * 1024 * 1024
        if (file.size > maxImageBytes) {
          throw new Error(`Image is too large. Please upload up to ${MAX_IMAGE_SIZE_MB} MB.`)
        }
      }

      let imageUrl = null
      if (file) {
        setSubmitStage('Uploading image...')
        imageUrl = await uploadListingImage({ userId: user.id, file })
      }

      const payload = {
        user_id: user.id,
        category_id: Number(form.category_id),
        title: form.title.trim(),
        description: form.description.trim() || null,
        price: Number(form.price),
        listing_type: form.listing_type,
        image_url: imageUrl,
      }

      setSubmitStage('Saving listing...')
      const { data: inserted, error: insertError } = await withTimeout(
        supabase
          .from('listings')
          .insert(payload)
          .select('id')
          .single(),
        10000,
        'Saving listing timed out. Please try again.',
      )

      if (insertError) {
        throw new Error(insertError.message)
      }

      setSubmitStage('Done! Redirecting...')
      navigate(`/listing/${inserted.id}`)
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
      setSubmitStage('')
    }
  }

  return (
    <section className="form-layout">
      <div className="form-card">
        <p className="eyebrow">Create a listing</p>
        <h1>Post your item in under a minute</h1>
        <form onSubmit={onSubmit} className="stack-form">
          <label>
            <span>Title</span>
            <input name="title" value={form.title} onChange={onChange} required maxLength={120} />
          </label>

          <label>
            <span>Description</span>
            <textarea name="description" value={form.description} onChange={onChange} rows={4} />
          </label>

          <div className="form-two">
            <label>
              <span>Price (INR)</span>
              <input name="price" value={form.price} onChange={onChange} type="number" min="1" step="0.01" required />
            </label>

            <label>
              <span>Type</span>
              <select className="field-select" name="listing_type" value={form.listing_type} onChange={onChange}>
                <option value="sell">Sell</option>
                <option value="rent">Rent</option>
              </select>
            </label>
          </div>

          <label>
            <span>Category</span>
            <select
              className="field-select"
              name="category_id"
              value={form.category_id}
              onChange={onChange}
              required
              disabled={categoriesLoading}
            >
              {categoriesLoading ? <option value="">Loading categories...</option> : null}
              {categoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Image</span>
            <input
              className="file-input"
              type="file"
              accept="image/*"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </label>

          {error ? <p className="error-note">{error}</p> : null}
          {submitting && submitStage ? <p className="muted">{submitStage}</p> : null}

          <button className="cta-button" type="submit" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish listing'}
          </button>
        </form>
      </div>
    </section>
  )
}