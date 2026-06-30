'use client'

/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Trash,
  Image as ImageIcon,
  CheckCircle,
  HelpCircle,
  Info,
  Calendar,
  Layers,
  Clock,
  ChevronRight,
  Loader2,
  X,
} from 'lucide-react'

interface TripFormProps {
  initialData?: {
    id: string
    title: string
    destination: string
    description: string
    meetingPoint: string
    startDate: string
    endDate: string
    quota: number
    status: 'DRAFT' | 'OPEN_BOOKING' | 'FULL_BOOKED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
    tripPackages: Array<{ id?: string; name: string; price: number; description: string | null }>
    itineraries: Array<{
      id?: string
      dayNumber: number
      title: string
      description: string
      startTime: string | null
      endTime: string | null
      sortOrder: number
    }>
    tripInfoItems: Array<{ id?: string; type: 'INCLUSION' | 'EXCLUSION' | 'REQUIREMENT'; content: string }>
    tripFaqs: Array<{ id?: string; question: string; answer: string; sortOrder: number }>
    gallery?: Array<{ id: string; url: string; isPrimary: boolean; sortOrder: number; altText?: string | null }>
  }
  onSubmitAction: (prevState: any, formData: FormData) => Promise<{ success: boolean; tripId?: string; error?: string }>
  submitLabel: string
}

export default function TripForm({ initialData, onSubmitAction, submitLabel }: TripFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // 1. Core Fields State
  const [title, setTitle] = useState(initialData?.title || '')
  const [destination, setDestination] = useState(initialData?.destination || '')
  const [description, setDescription] = useState(initialData?.description || '')
  const [meetingPoint, setMeetingPoint] = useState(initialData?.meetingPoint || '')
  
  // Format dates for input type="date"
  const formatDateForInput = (dateStr?: string) => {
    if (!dateStr) return ''
    return dateStr.split('T')[0]
  }
  const [startDate, setStartDate] = useState(formatDateForInput(initialData?.startDate))
  const [endDate, setEndDate] = useState(formatDateForInput(initialData?.endDate))
  const [quota, setQuota] = useState(initialData?.quota || 10)
  const [status, setStatus] = useState<any>(initialData?.status || 'DRAFT')

  // 2. Pricing Packages State
  const [packages, setPackages] = useState<Array<{ name: string; price: number; description: string }>>(
    initialData?.tripPackages.map((p) => ({
      name: p.name,
      price: Number(p.price),
      description: p.description || '',
    })) || [{ name: 'Standard', price: 0, description: '' }]
  )

  // 3. Itineraries State
  const [itineraries, setItineraries] = useState<
    Array<{ dayNumber: number; title: string; description: string; startTime: string; endTime: string; sortOrder: number }>
  >(
    initialData?.itineraries.map((i) => ({
      dayNumber: i.dayNumber,
      title: i.title,
      description: i.description,
      startTime: i.startTime || '',
      endTime: i.endTime || '',
      sortOrder: i.sortOrder,
    })) || [{ dayNumber: 1, title: 'Penjemputan & Briefing', description: '', startTime: '08:00', endTime: '12:00', sortOrder: 0 }]
  )

  // 4. Info Items State
  const [infoItems, setInfoItems] = useState<Array<{ type: 'INCLUSION' | 'EXCLUSION' | 'REQUIREMENT'; content: string }>>(
    initialData?.tripInfoItems.map((i) => ({
      type: i.type,
      content: i.content,
    })) || [
      { type: 'INCLUSION', content: '' },
      { type: 'EXCLUSION', content: '' },
    ]
  )

  // 5. FAQs State
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string; sortOrder: number }>>(
    initialData?.tripFaqs.map((f) => ({
      question: f.question,
      answer: f.answer,
      sortOrder: f.sortOrder,
    })) || []
  )

  // 6. Media Gallery State
  const [uploadedImages, setUploadedImages] = useState<
    Array<{ id: string; url: string; isPrimary: boolean; sortOrder: number; altText?: string }>
  >(
    initialData?.gallery?.map((g) => ({
      id: g.id,
      url: g.url,
      isPrimary: g.isPrimary,
      sortOrder: g.sortOrder,
      altText: g.altText || '',
    })) || []
  )

  const [uploading, setUploading] = useState(false)

  // Handles Local Image File Upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    setErrorMsg(null)

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const formData = new FormData()
        formData.append('file', file)

        const res = await fetch('/api/media/upload', {
          method: 'POST',
          body: formData,
        })

        if (!res.ok) {
          const errData = await res.json()
          throw new Error(errData.error || 'Gagal mengunggah file')
        }

        const data = await res.json()
        const isFirstImage = uploadedImages.length === 0 && i === 0

        setUploadedImages((prev) => [
          ...prev,
          {
            id: data.mediaId,
            url: data.url,
            isPrimary: isFirstImage,
            sortOrder: prev.length,
            altText: file.name.split('.')[0],
          },
        ])
      }
    } catch (err: any) {
      console.error(err)
      setErrorMsg(err.message || 'Gagal mengunggah beberapa berkas gambar.')
    } finally {
      setUploading(false)
    }
  }

  // Removes Image from list
  const removeImage = (index: number) => {
    const target = uploadedImages[index]
    const updated = uploadedImages.filter((_, i) => i !== index)
    
    // Adjust primary selection if removed image was primary
    if (target.isPrimary && updated.length > 0) {
      updated[0].isPrimary = true
    }
    setUploadedImages(updated)
  }

  // Marks an image as primary thumbnail
  const setPrimaryImage = (index: number) => {
    setUploadedImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }))
    )
  }

  // Pricing helper
  const addPackage = () => setPackages([...packages, { name: '', price: 0, description: '' }])
  const removePackage = (index: number) => setPackages(packages.filter((_, i) => i !== index))
  const updatePackage = (index: number, key: string, val: any) => {
    setPackages(packages.map((p, i) => (i === index ? { ...p, [key]: val } : p)))
  }

  // Itinerary helper
  const addItinerary = () => {
    const nextDay = itineraries.length + 1
    setItineraries([...itineraries, { dayNumber: nextDay, title: '', description: '', startTime: '08:00', endTime: '17:00', sortOrder: nextDay }])
  }
  const removeItinerary = (index: number) => {
    const updated = itineraries.filter((_, i) => i !== index)
    // auto-reorder day numbers
    setItineraries(updated.map((it, idx) => ({ ...it, dayNumber: idx + 1 })))
  }
  const updateItinerary = (index: number, key: string, val: any) => {
    setItineraries(itineraries.map((it, i) => (i === index ? { ...it, [key]: val } : it)))
  }

  // Info items helper
  const addInfoItem = (type: 'INCLUSION' | 'EXCLUSION' | 'REQUIREMENT') => {
    setInfoItems([...infoItems, { type, content: '' }])
  }
  const removeInfoItem = (index: number) => setInfoItems(infoItems.filter((_, i) => i !== index))
  const updateInfoItem = (index: number, content: string) => {
    setInfoItems(infoItems.map((item, i) => (i === index ? { ...item, content } : item)))
  }

  // FAQs helper
  const addFaq = () => setFaqs([...faqs, { question: '', answer: '', sortOrder: faqs.length }])
  const removeFaq = (index: number) => setFaqs(faqs.filter((_, i) => i !== index))
  const updateFaq = (index: number, key: string, val: any) => {
    setFaqs(faqs.map((f, i) => (i === index ? { ...f, [key]: val } : f)))
  }

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    // Basic Validations
    if (!title) return setErrorMsg('Judul trip wajib diisi')
    if (!destination) return setErrorMsg('Destinasi wajib diisi')
    if (!startDate) return setErrorMsg('Tanggal mulai wajib diisi')
    if (!endDate) return setErrorMsg('Tanggal selesai wajib diisi')
    if (new Date(startDate) > new Date(endDate)) {
      return setErrorMsg('Tanggal mulai tidak boleh melebihi tanggal selesai')
    }

    startTransition(async () => {
      const payload = {
        title,
        destination,
        description,
        meetingPoint,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        quota: Number(quota),
        status,
        packages,
        itineraries,
        infoItems: infoItems.filter((i) => i.content.trim() !== ''),
        faqs: faqs.filter((f) => f.question.trim() !== ''),
        imageIds: uploadedImages.map((img) => img.id),
      }

      const submissionForm = new FormData()
      submissionForm.append('jsonData', JSON.stringify(payload))

      const result = await onSubmitAction(null, submissionForm)
      if (result.success) {
        router.push('/dashboard/trips')
        router.refresh()
      } else {
        setErrorMsg(result.error || 'Terjadi kesalahan sistem.')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10 max-w-6xl mx-auto pb-20">
      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm font-semibold flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column - Core Fields */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Card 1: Core Trip Info */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-white">
              <Calendar className="h-5 w-5 text-emerald-500" /> Detail Perjalanan
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Judul Perjalanan
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Open Trip Bromo Sunrise Premium"
                  className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Destinasi Utama
                  </label>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Contoh: Taman Nasional Bromo"
                    className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Titik Kumpul (Meeting Point)
                  </label>
                  <input
                    type="text"
                    value={meetingPoint}
                    onChange={(e) => setMeetingPoint(e.target.value)}
                    placeholder="Contoh: Stasiun Malang Kota Baru"
                    className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Tanggal Mulai Keberangkatan
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Tanggal Selesai Keberangkatan
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Deskripsi Perjalanan
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tuliskan gambaran umum, atraksi utama, dan detail daya tarik perjalanan di sini..."
                  rows={5}
                  className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm resize-none"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Pricing Packages (Single Source of Truth for Prices) */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                <Layers className="h-5 w-5 text-emerald-500" /> Paket Harga Perjalanan
              </h2>
              <button
                type="button"
                onClick={addPackage}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-emerald-500 text-xs font-bold text-zinc-300 hover:text-white transition-all bg-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Paket
              </button>
            </div>

            <div className="space-y-4">
              {packages.map((pkg, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-zinc-800 bg-zinc-950/70 relative space-y-3">
                  {packages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePackage(idx)}
                      className="absolute top-4 right-4 text-zinc-500 hover:text-red-400 transition-all"
                    >
                      <Trash className="h-4 w-4" />
                    </button>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Nama Paket
                      </label>
                      <input
                        type="text"
                        value={pkg.name}
                        onChange={(e) => updatePackage(idx, 'name', e.target.value)}
                        placeholder="Contoh: Penginapan Sharing Room / Private Villa"
                        className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Harga (IDR)
                      </label>
                      <input
                        type="number"
                        value={pkg.price}
                        onChange={(e) => updatePackage(idx, 'price', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                      Deskripsi Paket (Optional)
                    </label>
                    <input
                      type="text"
                      value={pkg.description}
                      onChange={(e) => updatePackage(idx, 'description', e.target.value)}
                      placeholder="Contoh: Minimal pemesanan 2 pax, kasur twin bed..."
                      className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Itineraries (with timings & sortOrder) */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                <Clock className="h-5 w-5 text-emerald-500" /> Rencana Perjalanan (Itinerary)
              </h2>
              <button
                type="button"
                onClick={addItinerary}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-emerald-500 text-xs font-bold text-zinc-300 hover:text-white transition-all bg-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Hari
              </button>
            </div>

            <div className="space-y-4">
              {itineraries.map((it, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-zinc-800 bg-zinc-950/70 relative space-y-4">
                  <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
                    <span className="text-xs font-bold text-emerald-400">
                      HARI KE-{it.dayNumber}
                    </span>
                    {itineraries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItinerary(idx)}
                        className="text-zinc-500 hover:text-red-400 transition-all"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Judul Aktivitas Utama
                      </label>
                      <input
                        type="text"
                        value={it.title}
                        onChange={(e) => updateItinerary(idx, 'title', e.target.value)}
                        placeholder="Contoh: Perjalanan Menuju Kawah Bromo"
                        className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Waktu Mulai (HH:MM)
                      </label>
                      <input
                        type="text"
                        value={it.startTime}
                        onChange={(e) => updateItinerary(idx, 'startTime', e.target.value)}
                        placeholder="08:00"
                        className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        Waktu Selesai (HH:MM)
                      </label>
                      <input
                        type="text"
                        value={it.endTime}
                        onChange={(e) => updateItinerary(idx, 'endTime', e.target.value)}
                        placeholder="17:00"
                        className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase mb-1">
                      Detail Aktivitas Hari Ini
                    </label>
                    <textarea
                      value={it.description}
                      onChange={(e) => updateItinerary(idx, 'description', e.target.value)}
                      placeholder="Uraikan jadwal harian perjalanan, tempat makan, akomodasi malam ini secara mendetail..."
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Sidebar Config & Uploads */}
        <div className="space-y-8">
          
          {/* Card 4: Publishing Status & Quota */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-500" /> Pengaturan Tur
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Status Perjalanan
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm"
                >
                  <option value="DRAFT">DRAF (Disembunyikan)</option>
                  <option value="OPEN_BOOKING">BUKA PEMESANAN (Aktif)</option>
                  <option value="FULL_BOOKED">PENUH (Kunci Booking)</option>
                  <option value="ONGOING">SEDANG BERJALAN</option>
                  <option value="COMPLETED">SELESAI</option>
                  <option value="CANCELLED">BATAL</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                  Kuota Kursi (Global Trip Quota)
                </label>
                <input
                  type="number"
                  value={quota}
                  onChange={(e) => setQuota(Number(e.target.value))}
                  min={1}
                  className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-white focus:border-emerald-500 focus:outline-none transition-all text-sm font-mono"
                />
                <span className="text-[10px] text-zinc-500 mt-1 block">
                  Kuota total kursi terisi untuk seluruh pemesanan trip ini.
                </span>
              </div>
            </div>
          </div>

          {/* Card 5: Media Gallery Upload (Polymorphic Media) */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-emerald-500" /> Galeri Gambar Trip
            </h2>

            <div className="space-y-4">
              {/* Upload Input */}
              <div className="relative border-2 border-dashed border-zinc-800 hover:border-emerald-500/50 rounded-xl p-6 transition-all text-center">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />
                {uploading ? (
                  <div className="flex flex-col items-center gap-2 text-zinc-400 py-2">
                    <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                    <span className="text-xs">Mengunggah gambar ke server...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-zinc-400">
                    <Plus className="h-8 w-8 text-zinc-600" />
                    <span className="text-xs font-semibold">Tarik berkas atau klik untuk unggah</span>
                    <span className="text-[10px] text-zinc-600">JPEG, PNG, WebP (Maks. 5MB per berkas)</span>
                  </div>
                )}
              </div>

              {/* Uploaded thumbnails */}
              {uploadedImages.length > 0 && (
                <div className="grid grid-cols-2 gap-3 mt-4">
                  {uploadedImages.map((img, idx) => (
                    <div
                      key={idx}
                      className={`relative group rounded-xl overflow-hidden border bg-zinc-950 aspect-video ${
                        img.isPrimary ? 'border-emerald-500 shadow-md shadow-emerald-500/10' : 'border-zinc-800'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt={img.altText || 'trip preview'} className="w-full h-full object-cover" />
                      
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        {!img.isPrimary && (
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(idx)}
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold"
                            title="Jadikan Cover Utama"
                          >
                            Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px]"
                          title="Hapus gambar"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      
                      {img.isPrimary && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-extrabold bg-emerald-500 text-black uppercase tracking-wider">
                          Cover
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card 6: Inclusions / Exclusions */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Info className="h-5 w-5 text-emerald-500" /> Informasi Penting
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => addInfoItem('INCLUSION')}
                  className="px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500 text-[10px] text-zinc-300 font-bold"
                >
                  + Inklusi
                </button>
                <button
                  type="button"
                  onClick={() => addInfoItem('EXCLUSION')}
                  className="px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500 text-[10px] text-zinc-300 font-bold"
                >
                  + Eksklusi
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {infoItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-start relative group">
                  <span
                    className={`px-1.5 py-1 rounded text-[8px] font-bold ${
                      item.type === 'INCLUSION'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : item.type === 'EXCLUSION'
                        ? 'bg-red-500/10 text-red-400'
                        : 'bg-zinc-500/10 text-zinc-400'
                    }`}
                  >
                    {item.type}
                  </span>
                  <input
                    type="text"
                    value={item.content}
                    onChange={(e) => updateInfoItem(idx, e.target.value)}
                    placeholder={
                      item.type === 'INCLUSION'
                        ? 'Tiket masuk, air mineral...'
                        : 'Makan pribadi, dokumentasi...'
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 text-white text-xs focus:border-emerald-500 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => removeInfoItem(idx)}
                    className="text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity pt-1.5"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Card 7: Frequently Asked Questions (TripFaq) */}
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-emerald-500" /> Tanya Jawab (FAQ)
              </h2>
              <button
                type="button"
                onClick={addFaq}
                className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500 text-[10px] text-zinc-300 font-bold"
              >
                <Plus className="h-3 w-3" /> FAQ
              </button>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-zinc-800 bg-zinc-950/70 relative space-y-2">
                  <button
                    type="button"
                    onClick={() => removeFaq(idx)}
                    className="absolute top-2 right-2 text-zinc-600 hover:text-red-400"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                  <div>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                      placeholder="Pertanyaan (e.g. Apakah kids friendly?)"
                      className="w-full px-2 py-1.5 rounded border border-zinc-800 bg-zinc-900 text-white text-[11px] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <textarea
                      value={faq.answer}
                      onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                      placeholder="Jawaban..."
                      rows={2}
                      className="w-full px-2 py-1.5 rounded border border-zinc-800 bg-zinc-900 text-white text-[11px] focus:outline-none focus:border-emerald-500 resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/50 text-white font-bold rounded-xl transition-all shadow-xl shadow-emerald-500/10 flex items-center justify-center gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> Menyimpan...
                </>
              ) : (
                <>
                  {submitLabel} <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </form>
  )
}
