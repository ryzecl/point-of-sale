import { useForm, usePage } from '@inertiajs/react';
import { EditIcon, Loader2, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { FileUpload } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { Category, Item, PublicAppSettings } from '@/types';

interface FormItemProps {
    item?: Item;
    categories: Category[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hideTrigger?: boolean;
}

function FormItemBody({
    item,
    categories,
    defaultMinStock,
    onClose,
}: {
    item?: Item;
    categories: Category[];
    defaultMinStock: number;
    onClose: () => void;
}) {
    const isEdit = Boolean(item);

    const { data, setData, post, transform, processing, errors } = useForm<{
        name: string;
        description: string;
        price: number | '';
        stock: number | '';
        min_stock: number | '';
        category_id: string;
        is_active: boolean;
        img: File | string | null;
    }>({
        name: item?.name ?? '',
        description: item?.description ?? '',
        price: item?.price ?? '',
        stock: item?.stock ?? '',
        min_stock: item?.min_stock ?? defaultMinStock,
        category_id: item?.category_id?.toString() ?? '',
        is_active: item ? Boolean(item.is_active) : true,
        img: item?.img ?? null,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (isEdit && item) {
            // POST with _method=put so multipart file uploads are parsed by PHP.
            transform((formData) => ({
                ...formData,
                img: formData.img instanceof File ? formData.img : null,
                _method: 'put',
            }));
            post(`/items/${item.id}`, options);
        } else {
            transform((formData) => formData);
            post('/items', options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="mb-0 shrink-0 border-b border-border px-6 py-4 text-left">
                <DialogTitle>
                    {isEdit ? 'Edit Item' : 'Create Item'}
                </DialogTitle>
                <DialogDescription>
                    {isEdit
                        ? 'Update menu item pricing, stock thresholds, and visibility.'
                        : 'Add a new item to your catalog and cashier POS.'}
                </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
                <div className="space-y-1.5">
                    <Label htmlFor="name" required>
                        Item Name
                    </Label>
                    <Input
                        id="name"
                        value={data.name}
                        onChange={(event) =>
                            setData('name', event.target.value)
                        }
                        placeholder="Enter item name..."
                        className="h-10 text-base md:text-sm"
                        required
                    />
                    <InputError message={errors.name} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="category_id" required>
                            Category
                        </Label>
                        <Select
                            value={data.category_id}
                            onValueChange={(value) =>
                                setData('category_id', value)
                            }
                            required
                        >
                            <SelectTrigger id="category_id" className="h-10">
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            <SelectContent>
                                {categories.map((cat) => (
                                    <SelectItem
                                        key={cat.id}
                                        value={cat.id.toString()}
                                    >
                                        {cat.cat_name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors.category_id} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="price" required>
                            Price (Rp)
                        </Label>
                        <Input
                            id="price"
                            type="number"
                            min={0}
                            value={data.price}
                            onChange={(event) =>
                                setData(
                                    'price',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                            placeholder="25000"
                            className="h-10 font-mono text-base tabular-nums md:text-sm"
                            required
                        />
                        <InputError message={errors.price} />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="stock" required>
                            Current Stock
                        </Label>
                        <Input
                            id="stock"
                            type="number"
                            min={0}
                            value={data.stock}
                            onChange={(event) =>
                                setData(
                                    'stock',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                            placeholder="100"
                            className="h-10 font-mono text-base tabular-nums md:text-sm"
                            required
                        />
                        <InputError message={errors.stock} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="min_stock" required>
                            Min. Stock Alert
                        </Label>
                        <Input
                            id="min_stock"
                            type="number"
                            min={0}
                            value={data.min_stock}
                            onChange={(event) =>
                                setData(
                                    'min_stock',
                                    event.target.value === ''
                                        ? ''
                                        : Number(event.target.value),
                                )
                            }
                            placeholder="5"
                            className="h-10 font-mono text-base tabular-nums md:text-sm"
                            required
                        />
                        <InputError message={errors.min_stock} />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="description">
                        Description{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                            (Optional)
                        </span>
                    </Label>
                    <Textarea
                        id="description"
                        value={data.description}
                        onChange={(event) =>
                            setData('description', event.target.value)
                        }
                        placeholder="Short description..."
                        className="min-h-16 text-base md:text-sm"
                    />
                    <InputError message={errors.description} />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3">
                    <div className="space-y-0.5">
                        <Label htmlFor="status" className="text-sm font-medium">
                            Active Status
                        </Label>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                            Show this item in Cashier and Online Ordering.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span
                            className={
                                data.is_active
                                    ? 'text-xs font-medium text-emerald-700 dark:text-emerald-400'
                                    : 'text-xs text-zinc-600 dark:text-zinc-300'
                            }
                        >
                            {data.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <Switch
                            id="status"
                            checked={data.is_active}
                            onCheckedChange={(checked) =>
                                setData('is_active', checked)
                            }
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="img">
                        Product Image{' '}
                        <span className="text-xs font-normal text-muted-foreground">
                            (Optional)
                        </span>
                    </Label>
                    <FileUpload
                        id="img"
                        value={data.img}
                        onChange={(file) => setData('img', file)}
                        onRemove={() => setData('img', null)}
                    />
                    <InputError message={errors.img} />
                </div>
            </div>

            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-muted/30 px-6 py-4">
                <Button
                    variant="outline"
                    type="button"
                    onClick={onClose}
                    className="min-h-10"
                >
                    Cancel
                </Button>
                <Button
                    disabled={processing}
                    type="submit"
                    className="min-h-10 gap-2"
                >
                    {processing && (
                        <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                        />
                    )}
                    {isEdit ? 'Save Changes' : 'Create Item'}
                </Button>
            </DialogFooter>
        </form>
    );
}

const FormItem = ({
    item,
    categories,
    open: controlledOpen,
    onOpenChange,
    hideTrigger = false,
}: FormItemProps) => {
    const isEdit = Boolean(item);
    const { appSettings } = usePage<{ appSettings?: PublicAppSettings }>()
        .props;
    const defaultMinStock = appSettings?.tax.default_min_stock ?? 5;
    const [internalOpen, setInternalOpen] = useState(false);
    const open = controlledOpen ?? internalOpen;
    const setOpen = onOpenChange ?? setInternalOpen;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!hideTrigger && (
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        variant={isEdit ? 'ghost' : 'default'}
                        size={isEdit ? 'icon' : 'default'}
                        aria-label={
                            isEdit ? `Edit item ${item?.name}` : undefined
                        }
                        className={
                            isEdit
                                ? 'h-10 w-10 transition-colors hover:text-primary sm:h-8 sm:w-8'
                                : 'min-h-10'
                        }
                    >
                        {isEdit ? (
                            <EditIcon className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <>
                                <Plus
                                    className="mr-2 h-4 w-4"
                                    aria-hidden="true"
                                />
                                Add Item
                            </>
                        )}
                    </Button>
                </DialogTrigger>
            )}

            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
                {open && (
                    <FormItemBody
                        key={item?.id ?? 'new'}
                        item={item}
                        categories={categories}
                        defaultMinStock={defaultMinStock}
                        onClose={() => setOpen(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default FormItem;
