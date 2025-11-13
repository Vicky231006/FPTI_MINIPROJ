import React from 'react'

export default function UploadCSV(){
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [preview, setPreview] = React.useState<any[]>([])

  function onFile(e: React.ChangeEvent<HTMLInputElement>){
    const f = e.target.files && e.target.files[0]
    if(!f) return
    const reader = new FileReader()
    reader.onload = ()=>{
      const text = reader.result as string
      const rows = text.split(/\r?\n/).filter(Boolean)
      const items = rows.slice(1).map(r=>{
        const cols = r.split(',')
        return { date: cols[0], amount: cols[1], description: cols[2] }
      })
      setPreview(items)
    }
    reader.readAsText(f)
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="text/csv" onChange={onFile} />
      <div className="mt-4">
        {preview.slice(0,5).map((p,i)=> (
          <div key={i} className="p-2 border-b">{p.date} — {p.amount} — {p.description}</div>
        ))}
      </div>
    </div>
  )
}
