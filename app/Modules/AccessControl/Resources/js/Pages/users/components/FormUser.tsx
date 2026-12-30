import { useForm } from '@inertiajs/react';
import { EditIcon, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { User, Role } from '@/types';

interface FormUserProps {
    user?: User;
    roles: Role[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hideTrigger?: boolean;
}

const FormUser = ({
    user,
    roles,
    open: controlledOpen,
    onOpenChange,
    hideTrigger = false,
}: FormUserProps) => {
    const isEdit = !!user;
    const [internalOpen, setInternalOpen] = useState(false);
    const open = controlledOpen ?? internalOpen;
    const setOpen = onOpenChange ?? setInternalOpen;

    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm({
            name: user?.name || '',
            email: user?.email || '',
            password: '',
            role: user?.role?.role_name || '',
        });

    useEffect(() => {
        if (open && user) {
            setData({
                name: user.name || '',
                email: user.email || '',
                password: '',
                role: user.role?.role_name || '',
            });
        }
    }, [open, user, setData]);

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
            put(`/users/${user.id}`, {
                onSuccess: () => {
                    reset();
                    setOpen(false);
                },
            });
        } else {
            post('/users', {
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
                        aria-label={isEdit ? `Edit user ${user.name}` : undefined}
                        className={
                            isEdit
                                ? 'h-10 w-10 transition-colors hover:text-primary sm:h-8 sm:w-8'
                                : 'min-h-10'
                        }
                    >
                        {isEdit ? (
                            <EditIcon className="h-4 w-4" />
                        ) : (
                            <>
                                <Plus className="mr-2 h-4 w-4" /> Add User
                            </>
                        )}
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <DialogHeader>
                        <DialogTitle>
                            {isEdit ? 'Edit User' : 'Add New User'}
                        </DialogTitle>
                        <DialogDescription>
                            {isEdit
                                ? 'Update user information below. Leave password empty to keep current password.'
                                : 'Create a new user account by filling in the details below.'}
                        </DialogDescription>
                    </DialogHeader>
                    <FieldGroup>
                        <Field>
                            <Label htmlFor="name" required>
                                Full Name
                            </Label>
                            <Input
                                id="name"
                                value={data.name}
                                onChange={(e) =>
                                    setData('name', e.target.value)
                                }
                                placeholder="Full name"
                                required
                            />
                            <InputError message={errors.name} />
                        </Field>
                        <Field>
                            <Label htmlFor="email" required>
                                Email Address
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) =>
                                    setData('email', e.target.value)
                                }
                                placeholder="name@company.com"
                                required
                            />
                            <InputError message={errors.email} />
                        </Field>
                        <Field>
                            <Label htmlFor="password" required={!isEdit}>
                                Password{' '}
                                {isEdit && (
                                    <span className="font-normal text-muted-foreground">
                                        (Optional)
                                    </span>
                                )}
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                placeholder="••••••••"
                                required={!isEdit}
                            />
                            <InputError message={errors.password} />
                        </Field>
                        <Field>
                            <Label htmlFor="role" required>
                                Role
                            </Label>
                            <Select
                                value={data.role}
                                onValueChange={(value) =>
                                    setData('role', value)
                                }
                                required
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {roles.map((role) => (
                                        <SelectItem
                                            key={role.id}
                                            value={role.role_name}
                                        >
                                            {role.role_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.role} />
                        </Field>
                    </FieldGroup>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <DialogClose asChild>
                            <Button variant="outline" type="button">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button disabled={processing} type="submit">
                            {processing ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default FormUser;
