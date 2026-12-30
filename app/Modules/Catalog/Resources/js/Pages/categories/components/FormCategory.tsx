import { useForm } from '@inertiajs/react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Category } from '@/types';

interface FormCategoryProps {
    category?: Category;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hideTrigger?: boolean;
}

function FormCategoryBody({
    category,
    onClose,
}: {
    category?: Category;
    onClose: () => void;
}) {
    const isEdit = Boolean(category);

    const { data, setData, post, put, processing, errors } = useForm({
        cat_name: category?.cat_name ?? '',
        description: category?.description ?? '',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (isEdit && category) {
            put(`/categories/${category.id}`, options);
        } else {
            post('/categories', options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="mb-0 shrink-0 border-b border-border px-6 py-4 text-left">
                <DialogTitle>
                    {isEdit ? 'Edit Category' : 'Create Category'}
                </DialogTitle>
                <DialogDescription>
                    Organize your menu items under clear categories.
                </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5">
                <div className="space-y-1.5">
                    <Label htmlFor="cat_name" required>
                        Category Name
                    </Label>
                    <Input
                        id="cat_name"
                        value={data.cat_name}
                        onChange={(event) =>
                            setData('cat_name', event.target.value)
                        }
                        placeholder="Coffee, Non-Coffee, Snack"
                        className="h-10 text-base md:text-sm"
                        required
                    />
                    <InputError message={errors.cat_name} />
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
                        placeholder="Short category description..."
                        className="min-h-20 text-base md:text-sm"
                    />
                    <InputError message={errors.description} />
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
                    {isEdit ? 'Save Changes' : 'Create Category'}
                </Button>
            </DialogFooter>
        </form>
    );
}

const FormCategory = ({
    category,
    open: controlledOpen,
    onOpenChange,
    hideTrigger = false,
}: FormCategoryProps) => {
    const isEdit = Boolean(category);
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
                            isEdit
                                ? `Edit category ${category?.cat_name}`
                                : undefined
                        }
                        className={
                            isEdit
                                ? 'h-10 w-10 hover:text-primary sm:h-8 sm:w-8'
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
                                Add Category
                            </>
                        )}
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
                {open && (
                    <FormCategoryBody
                        key={category?.id ?? 'new'}
                        category={category}
                        onClose={() => setOpen(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default FormCategory;
