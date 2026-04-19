
"use client";

import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFirestore } from '@/firebase';
import { doc, increment, serverTimestamp } from 'firebase/firestore';
import { setDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Upload, X, Loader2, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { suggestImageFilename } from '@/ai/flows/suggest-image-filename-flow';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface UploadMediaDialogProps {
  artistId: string;
  albumId: string;
  albumName: string;
  children: React.ReactNode;
}

interface UploadFile {
  file: File;
  preview: string;
  status: 'idle' | 'compressing' | 'analyzing' | 'uploading' | 'complete' | 'error';
  suggestedName?: string;
  finalName: string;
  base64?: string;
  error?: string;
}

export function UploadMediaDialog({ artistId, albumId, albumName, children }: UploadMediaDialogProps) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const db = useFirestore();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setFiles([]);
    setIsProcessing(false);
  };

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Aggressive Guardian Compression to stay under 1MB Firestore limit
          // Target max resolution 1600px while maintaining aspect ratio
          const maxDim = 1600;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = (height / width) * maxDim;
              width = maxDim;
            } else {
              width = (width / height) * maxDim;
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Iterate quality to ensure result is small enough (roughly 500KB safely)
          let quality = 0.7;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          
          // If still too large, keep reducing quality
          while (dataUrl.length > 800000 && quality > 0.1) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          resolve(dataUrl);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        preview: URL.createObjectURL(file),
        status: 'idle' as const,
        finalName: file.name
      }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const startUpload = async () => {
    if (!db) return;
    setIsProcessing(true);

    const updatedFiles = [...files];

    for (let i = 0; i < updatedFiles.length; i++) {
      const item = updatedFiles[i];
      if (item.status === 'complete') continue;

      try {
        // 1. Compression
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'compressing';
          return next;
        });
        const base64 = await compressImage(item.file);
        
        // 2. AI Analysis
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'analyzing';
          next[i].base64 = base64;
          return next;
        });
        
        const aiResponse = await suggestImageFilename({ imageDataUri: base64 });
        const suggestedName = aiResponse.suggestedFilename || item.file.name;

        // 3. Save to Firestore
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'uploading';
          next[i].suggestedName = suggestedName;
          return next;
        });

        const id = Math.random().toString(36).substr(2, 9);
        const mediaRef = doc(db, 'artists', artistId, 'albums', albumId, 'media', id);
        const albumRef = doc(db, 'artists', artistId, 'albums', albumId);

        setDocumentNonBlocking(mediaRef, {
          id,
          artistId,
          albumId,
          originalFilename: item.file.name,
          filename: suggestedName,
          url: base64,
          thumbnailUrl: base64, // Local compression handles this
          mediaType: 'image',
          fileSize: base64.length,
          createdAt: new Date().toISOString()
        }, { merge: true });

        updateDocumentNonBlocking(albumRef, {
          mediaCount: increment(1),
          updatedAt: new Date().toISOString()
        });

        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'complete';
          return next;
        });

      } catch (err: any) {
        console.error("Upload Error:", err);
        setFiles(prev => {
          const next = [...prev];
          next[i].status = 'error';
          next[i].error = err.message;
          return next;
        });
      }
    }

    setIsProcessing(false);
    toast({
      title: "Archive Successful",
      description: `Archived ${updatedFiles.length} files to ${albumName}.`
    });
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { setOpen(val); if(!val) reset(); }}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="bg-mwr-card border-white/10 text-white max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold font-headline flex items-center gap-2">
            <Upload className="w-6 h-6 text-primary" />
            Archive to {albumName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-1 space-y-6">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-white/10 rounded-3xl p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-white/5 transition-all group"
          >
            <Input 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange}
            />
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-8 h-8 text-white/40 group-hover:text-primary transition-colors" />
            </div>
            <p className="text-muted-foreground font-medium">Click to select files or drag and drop</p>
            <p className="text-[10px] uppercase tracking-widest text-white/20 mt-2 font-bold">Max 1MB per asset (Optimized automatically)</p>
          </div>

          {files.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/40">Queue ({files.length})</h4>
              <div className="grid grid-cols-1 gap-2">
                {files.map((item, idx) => (
                  <div key={idx} className="bg-white/5 rounded-2xl p-3 flex items-center gap-4 border border-white/5">
                    <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-black/40">
                      <img src={item.preview} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{item.file.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {item.status === 'idle' && <span className="text-[10px] text-white/20 uppercase font-bold">Waiting</span>}
                        {item.status === 'compressing' && <span className="text-[10px] text-primary uppercase font-bold flex items-center gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" /> Optimizing</span>}
                        {item.status === 'analyzing' && <span className="text-[10px] text-secondary uppercase font-bold flex items-center gap-1"><Sparkles className="w-2.5 h-2.5 animate-pulse" /> AI Naming</span>}
                        {item.status === 'uploading' && <span className="text-[10px] text-primary uppercase font-bold flex items-center gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" /> Writing</span>}
                        {item.status === 'complete' && <span className="text-[10px] text-green-500 uppercase font-bold flex items-center gap-1"><CheckCircle2 className="w-2.5 h-2.5" /> Archived</span>}
                        {item.status === 'error' && <span className="text-[10px] text-destructive uppercase font-bold flex items-center gap-1"><AlertCircle className="w-2.5 h-2.5" /> Failed</span>}
                        
                        {item.suggestedName && (
                          <Badge variant="secondary" className="h-4 text-[9px] bg-secondary/10 text-secondary border-none lowercase font-mono">
                            {item.suggestedName}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {!isProcessing && item.status !== 'complete' && (
                      <Button variant="ghost" size="icon" onClick={() => removeFile(idx)} className="text-white/20 hover:text-destructive">
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="p-6 border-t border-white/10 gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={isProcessing} className="hover:bg-white/5">
            Cancel
          </Button>
          <Button 
            onClick={startUpload} 
            disabled={files.length === 0 || isProcessing}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 h-12 rounded-xl min-w-[160px]"
          >
            {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Upload className="w-5 h-5 mr-2" />}
            {isProcessing ? "Processing..." : `Archive ${files.length} Assets`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
