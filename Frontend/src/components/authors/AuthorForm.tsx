import React, { useState } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useBookStore } from '../../store/useBookStore';
import { useToast } from '../common/Toast';

export const AuthorForm = ({ onClose }: { onClose: () => void }) => {
    const { addAuthor, isLoading } = useBookStore();
    const { showToast } = useToast();
    const [authorData, setAuthorData] = useState({
        name: '',
        biography: '',
        nationality: ''
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!authorData.name.trim()) newErrors.name = "Name is required";
        if (!authorData.nationality.trim()) newErrors.nationality = "Nationality is required";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validate()) return;

        const trimmedData = {
            name: authorData.name.trim(),
            nationality: authorData.nationality.trim(),
            biography: authorData.biography.trim()
        };

        try {
            await addAuthor(trimmedData);
            showToast("Author added successfully", "success");
            onClose();
        } catch (error) {
            showToast("Failed to add author", "error");
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input
                label="Name"
                value={authorData.name}
                onChange={e => setAuthorData({ ...authorData, name: e.target.value })}
                error={errors.name}
                required
            />
            <Input
                label="Nationality"
                value={authorData.nationality}
                onChange={e => setAuthorData({ ...authorData, nationality: e.target.value })}
                error={errors.nationality}
                required
            />
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-300">Biography</label>
                <textarea
                    className="input-field w-full h-24 resize-none"
                    value={authorData.biography}
                    onChange={e => setAuthorData({ ...authorData, biography: e.target.value })}
                />
            </div>
            <div className="flex gap-3 mt-6">
                <Button type="submit" className="flex-1" isLoading={isLoading}>Add Author</Button>
                <Button variant="secondary" type="button" onClick={onClose} disabled={isLoading}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};
