import { useForm } from '@inertiajs/react';
import { EditIcon, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Field, FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Category } from '@/types';

interface FormCategoryProps {
    category?: Category;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hideTrigger?: boolean;
}

const FormCategory = ({
    category,
    open: controlledOpen,
    onOpenChange,
    hideTrigger = false,
}: FormCategoryProps) => {
    const isEdit = !!category;
    const [internalOpen, setInternalOpen] = useState(false);
    const open = controlledOpen ?? internalOpen;
    const setOpen = onOpenChange ?? setInternalOpen;

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            cat_name: category?.cat_name || '',
            description: category?.description || '',
        });

    useEffect(() => {
        if (open && category) {
            setData({
                cat_name: category.cat_name || '',
                description: category.description || '',
            });
        }
    }, [open, category, setData]);

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);

        if (!isOpen) {
            clearErrors();
            reset();
        }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (isEdit) {
            put(`/categories/${category.id}`, {
                onSuccess: () => {
                    reset();
                    setOpen(false);
                },
            });
        } else {
            post('/categories', {
                onSuccess: () => {
                    reset();
                    setOpen(false);
                },
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            {!hideTrigger && (
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        variant={isEdit ? 'ghost' : 'default'}
                        size={isEdit ? 'icon' : 'default'}
                        aria-label={
                            isEdit
                                ? `Edit category ${category.cat_name}`
                                : undefined
                        }
                        className={
                            isEdit
                                ? 'h-10 w-10 hover:text-primary sm:h-8 sm:w-8'
                                : 'min-h-10'
                        }
                    >
                        {isEdit ? (
                            <EditIcon className="h-4 w-4" />
                        ) : (
                            <>
                                <Plus className="mr-2 h-4 w-4" /> Add Category
                            </>
                        )}
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-sm">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>
                            {isEdit ? 'Edit Category' : 'Add Category'}
                        </DialogTitle>
                        <DialogDescription>
                            Add a category for your menu items. Click save when
                            you&apos;re done.
                        </DialogDescription>
                    </DialogHeader>
                    <FieldGroup>
                        <Field>
                            <Label htmlFor="cat_name" required>
                                Category Name
                            </Label>
                            <Input
                                id="cat_name"
                                value={data.cat_name}
                                onChange={(e) =>
                                    setData('cat_name', e.target.value)
                                }
                                placeholder="Snack, Drink, Dessert"
                                required
                            />
                            <InputError message={errors.cat_name} />
                        </Field>
                        <Field>
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                placeholder="Category description..."
                            />
                            <InputError message={errors.description} />
                        </Field>
                    </FieldGroup>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" type="button">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button disabled={processing} type="submit">
                            {processing ? 'Saving...' : 'Save'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default FormCategory;
