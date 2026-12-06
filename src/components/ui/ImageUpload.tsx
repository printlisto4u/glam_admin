import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';

export interface UploadedImage {
  url: string;
  publicId: string;
}

interface Props {
  label: string;
  value?: UploadedImage | null;
  onChange: (v: UploadedImage | null) => void;
  folder?: 'branding' | 'signatures' | 'products' | 'banners' | 'projects';
  hint?: string;
}

/** JPG / PNG / WEBP up to 5MB, uploaded to Cloudinary through the API. */
export function ImageUpload({ label, value, onChange, folder = 'branding', hint }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file?: File) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return void toast.error('Use a JPG, PNG or WEBP image');
    if (file.size > 5 * 1024 * 1024) return void toast.error('Image must be under 5MB');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('folder', folder);
      fd.append('file', file);
      const r = await api.post('/uploads/image', fd);
      onChange({ url: r.data.data.url, publicId: r.data.data.publicId });
      toast.success('Image uploaded');
    } catch (e) {
      toast.error(errorMessage(e, 'Upload failed'));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.16em]">{label}</p>
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden border border-hairline bg-white">
          {value?.url ? <img src={value.url} alt={label} className="max-h-full max-w-full object-contain" /> : <ImagePlus className="h-5 w-5 text-muted" aria-hidden="true" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="inline-flex min-h-[44px] items-center gap-2 border border-gold px-3 text-xs font-medium uppercase tracking-[0.16em] hover:bg-gold/10 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {value ? 'Replace' : 'Upload'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} aria-label={`Remove ${label}`} className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-red-700">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
