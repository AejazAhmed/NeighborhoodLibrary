import React, { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useMemberStore } from '../../store/useMemberStore';
import { useToast } from '../common/Toast';
import { MemberStatus, type Member } from '../../types';

interface MemberFormProps {
    editingMember: Member | null;
    onClose: () => void;
}

export const MemberForm: React.FC<MemberFormProps> = ({ editingMember, onClose }) => {
    const { addMember, updateMember, isLoading } = useMemberStore();
    const { showToast } = useToast();

    const [formData, setFormData] = useState<Omit<Member, 'id'>>(
        editingMember ? { ...editingMember } : {
            name: '',
            email: '',
            phone: '',
            membershipDate: new Date(),
            status: MemberStatus.Active,
            address: ''
        }
    );

    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.name.trim()) newErrors.name = "Name is required";
        if (!formData.email.trim()) newErrors.email = "Email is required";
        // Basic email regex
        if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            newErrors.email = "Invalid email format";
        }
        if (!formData.phone.trim()) newErrors.phone = "Phone is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validate()) {
            showToast("Please fix the errors in the form", "error");
            return;
        }

        const trimmedData = {
            ...formData,
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
            address: formData.address?.trim() || ''
        };

        try {
            if (editingMember) {
                await updateMember(editingMember.id, trimmedData);
                showToast("Member updated successfully", "success");
            } else {
                await addMember(trimmedData);
                showToast("Member added successfully", "success");
            }
            onClose();
        } catch (error) {
            console.error("Member form error:", error);
            showToast("Failed to save member", "error");
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input
                label="Full Name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. John Doe"
                error={errors.name}
                required
            />
            <div className="grid grid-cols-2 gap-4">
                <Input
                    label="Email Address"
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="john@example.com"
                    error={errors.email}
                    required
                />
                <Input
                    label="Phone Number"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1-555-0000"
                    error={errors.phone}
                    required
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Status</label>
                <select
                    className="input-field w-full"
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as MemberStatus })}
                >
                    {Object.values(MemberStatus).map(status => (
                        <option key={status} value={status}>{status}</option>
                    ))}
                </select>
            </div>
            <Input
                label="Home Address"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                placeholder="Street, City, Zip..."
            />
            <div className="flex gap-3 mt-6">
                <Button
                    type="submit"
                    className="flex-1"
                    isLoading={isLoading}
                    disabled={isLoading}
                >
                    {editingMember ? 'Update Member' : 'Register Member'}
                </Button>
                <Button
                    variant="secondary"
                    type="button"
                    onClick={onClose}
                    disabled={isLoading}
                >
                    Cancel
                </Button>
            </div>
        </form>
    );
};
