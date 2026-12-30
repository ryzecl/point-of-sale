import { RefreshCw, UploadCloud, X } from 'lucide-react';
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';

interface FileUploadProps {
    value?: File | string | null;
    onChange?: (file: File | null) => void;
    onRemove?: () => void;
    className?: string;
    accept?: string;
    id?: string;
}

export function FileUpload({
    value,
    onChange,
    onRemove,
    className,
    accept = 'image/*',
    id,
}: FileUploadProps) {
    const [preview, setPreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!value) {
            setPreview(null);
            return;
        }

        if (typeof value === 'string') {
            setPreview(value);
        } else if (value instanceof File) {
            const objectUrl = URL.createObjectURL(value);
            setPreview(objectUrl);
            return () => URL.revokeObjectURL(objectUrl);
        }
    }, [value]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (onChange) {
            onChange(file);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0] || null;
        if (onChange) {
            onChange(file);
        }
    };

    const triggerFileInput = () => {
        fileInputRef.current?.click();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerFileInput();
        }
    };

    return (
        <div
            className={cn(
                'group relative flex min-h-[160px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-muted/30 transition-colors hover:bg-muted/50',
                isDragging
                    ? 'border-primary bg-primary/5'
                    : 'border-muted-foreground/30',
                className,
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <input
                type="file"
                id={id}
                ref={fileInputRef}
                className="hidden"
                accept={accept}
                onChange={handleFileChange}
            />

            {preview ? (
                <div className="absolute inset-0 h-full w-full">
                    <img
                        src={preview}
                        alt="Uploaded product preview"
                        className="h-full w-full bg-background object-contain"
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-3 bg-zinc-950/60 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={triggerFileInput}
                            className="h-10 gap-2 px-4"
                        >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            Change
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onRemove) {
                                    onRemove();
                                }
                            }}
                            className="h-10 gap-2 px-4"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                            Remove
                        </Button>
                    </div>
                </div>
            ) : (
                <div
                    role="button"
                    tabIndex={0}
                    onClick={triggerFileInput}
                    onKeyDown={handleKeyDown}
                    aria-label="Upload product image"
                    className="flex h-full w-full cursor-pointer flex-col items-center justify-center p-6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                >
                    <div
                        className={cn(
                            'mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-background transition-colors',
                            isDragging ? 'border-primary text-primary' : '',
                        )}
                    >
                        <UploadCloud
                            className={cn(
                                'h-6 w-6 transition-colors',
                                isDragging
                                    ? 'text-primary'
                                    : 'text-muted-foreground',
                            )}
                            aria-hidden="true"
                        />
                    </div>
                    <p className="mb-1 text-sm font-semibold text-foreground">
                        Click or drag an image here
                    </p>
                    <p className="text-xs text-muted-foreground">
                        PNG, JPG, or WEBP (Max 2MB)
                    </p>
                </div>
            )}
        </div>
    );
}
