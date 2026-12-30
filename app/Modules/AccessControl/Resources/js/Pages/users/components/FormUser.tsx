import { useForm } from '@inertiajs/react';
import {
    EditIcon,
    Eye,
    EyeOff,
    Loader2,
    Plus,
    ShieldCheck,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { Role, User } from '@/types';
import {
    formatPermissionLabel,
    PermissionMatrix,
} from '../../../Components/PermissionMatrix';

interface FormUserProps {
    user?: User;
    roles: Role[];
    allPermissions: string[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hideTrigger?: boolean;
}

function getRolePermissions(roles: Role[], roleName: string): string[] {
    return roles.find((item) => item.role_name === roleName)?.permissions ?? [];
}

function FormUserBody({
    user,
    roles,
    allPermissions,
    onClose,
}: {
    user?: User;
    roles: Role[];
    allPermissions: string[];
    onClose: () => void;
}) {
    const isEdit = Boolean(user);
    const [showPassword, setShowPassword] = useState(false);

    const initialRoleName = user?.role?.role_name ?? '';
    const initialHasCustom = Boolean(user?.has_custom_permissions);
    const initialRolePermissions = getRolePermissions(roles, initialRoleName);
    const initialEffective = user?.effective_permissions
        ? [...user.effective_permissions]
        : [...initialRolePermissions];

    const { data, setData, post, put, processing, errors } = useForm<{
        name: string;
        email: string;
        password: string;
        role: string;
        use_custom_permissions: boolean;
        permissions: string[];
    }>({
        name: user?.name ?? '',
        email: user?.email ?? '',
        password: '',
        role: initialRoleName,
        use_custom_permissions: initialHasCustom,
        permissions: initialHasCustom
            ? initialEffective
            : initialRolePermissions,
    });

    const isSuperAdminRole = data.role === 'super_admin';
    const roleBaselinePermissions = getRolePermissions(roles, data.role);

    const handleRoleChange = (nextRole: string) => {
        setData((prev) => ({
            ...prev,
            role: nextRole,
            permissions: prev.use_custom_permissions
                ? prev.permissions
                : getRolePermissions(roles, nextRole),
        }));
    };

    const handleToggleCustom = (checked: boolean) => {
        setData((prev) => ({
            ...prev,
            use_custom_permissions: checked,
            permissions: checked
                ? prev.permissions.length > 0 || prev.use_custom_permissions
                    ? prev.permissions
                    : getRolePermissions(roles, prev.role)
                : getRolePermissions(roles, prev.role),
        }));
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (isEdit && user) {
            put(`/users/${user.id}`, options);
        } else {
            post('/users', options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="mb-0 shrink-0 border-b border-border px-6 py-4 text-left">
                <DialogTitle>
                    {isEdit ? 'Edit User' : 'Create User'}
                </DialogTitle>
                <DialogDescription>
                    {isEdit
                        ? 'Update account details, base role, or optional per-user permission overrides.'
                        : 'Create a user account and assign a base role with optional custom access.'}
                </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="name" required>
                            Full Name
                        </Label>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(event) =>
                                setData('name', event.target.value)
                            }
                            placeholder="Full name"
                            className="h-10 text-base md:text-sm"
                            required
                        />
                        <InputError message={errors.name} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="email" required>
                            Email Address
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            value={data.email}
                            onChange={(event) =>
                                setData('email', event.target.value)
                            }
                            placeholder="name@company.com"
                            className="h-10 text-base md:text-sm"
                            required
                        />
                        <InputError message={errors.email} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="password" required={!isEdit}>
                            Password{' '}
                            {isEdit && (
                                <span className="text-xs font-normal text-muted-foreground">
                                    (Optional)
                                </span>
                            )}
                        </Label>
                        <div className="relative">
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={data.password}
                                onChange={(event) =>
                                    setData('password', event.target.value)
                                }
                                placeholder={
                                    isEdit
                                        ? 'Leave blank to keep current'
                                        : 'Minimum 8 characters'
                                }
                                className="h-10 pr-10 text-base md:text-sm"
                                autoComplete="new-password"
                                required={!isEdit}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={
                                    showPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                                className="absolute top-0 right-0 h-10 w-10"
                            >
                                {showPassword ? (
                                    <EyeOff
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Eye
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </Button>
                        </div>
                        <InputError message={errors.password} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="role" required>
                            Base Role
                        </Label>
                        <Select
                            value={data.role}
                            onValueChange={handleRoleChange}
                            required
                        >
                            <SelectTrigger
                                id="role"
                                className="h-10 capitalize"
                            >
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                                {roles.map((role) => (
                                    <SelectItem
                                        key={role.id}
                                        value={role.role_name}
                                        className="capitalize"
                                    >
                                        {role.role_name.replace(/_/g, ' ')}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors.role} />
                    </div>
                </div>

                <div className="space-y-4 rounded-xl border border-border bg-card p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-0.5">
                            <Label
                                htmlFor="use-custom-permissions"
                                className="flex items-center gap-2 text-sm font-semibold text-foreground"
                            >
                                <ShieldCheck
                                    className="size-4 text-primary"
                                    aria-hidden="true"
                                />
                                Permission Access
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Override the base role by granting extra access
                                or restricting specific permissions for this
                                user.
                            </p>
                        </div>
                        {!isSuperAdminRole && (
                            <div className="flex shrink-0 items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                    Custom
                                </span>
                                <Switch
                                    id="use-custom-permissions"
                                    checked={data.use_custom_permissions}
                                    onCheckedChange={handleToggleCustom}
                                />
                            </div>
                        )}
                    </div>

                    {isSuperAdminRole ? (
                        <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-zinc-600 dark:text-zinc-300">
                            Super Admin has full unrestricted access to all
                            permissions.
                        </div>
                    ) : !data.role ? (
                        <div className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                            Select a base role above to view or customize
                            permissions.
                        </div>
                    ) : !data.use_custom_permissions ? (
                        <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
                            <p className="text-xs font-medium text-zinc-600 tabular-nums dark:text-zinc-300">
                                Inherits {roleBaselinePermissions.length}{' '}
                                permissions from{' '}
                                <span className="font-semibold text-foreground capitalize">
                                    {data.role.replace(/_/g, ' ')}
                                </span>
                            </p>
                            {roleBaselinePermissions.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {roleBaselinePermissions.map(
                                        (permission) => (
                                            <Badge
                                                key={permission}
                                                variant="secondary"
                                                className="text-[11px] font-normal"
                                            >
                                                {formatPermissionLabel(
                                                    permission,
                                                )}
                                            </Badge>
                                        ),
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <PermissionMatrix
                                allPermissions={allPermissions}
                                selected={data.permissions}
                                roleBaseline={roleBaselinePermissions}
                                onChange={(next) =>
                                    setData('permissions', next)
                                }
                                idPrefix={`user-${user?.id ?? 'new'}`}
                            />
                            <InputError message={errors.permissions} />
                        </div>
                    )}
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
                    {isEdit ? 'Save Changes' : 'Create User'}
                </Button>
            </DialogFooter>
        </form>
    );
}

const FormUser = ({
    user,
    roles,
    allPermissions,
    open: controlledOpen,
    onOpenChange,
    hideTrigger = false,
}: FormUserProps) => {
    const isEdit = Boolean(user);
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
                            isEdit ? `Edit user ${user?.name}` : undefined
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
                                Add User
                            </>
                        )}
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                {open && (
                    <FormUserBody
                        key={user?.id ?? 'new'}
                        user={user}
                        roles={roles}
                        allPermissions={allPermissions}
                        onClose={() => setOpen(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default FormUser;
