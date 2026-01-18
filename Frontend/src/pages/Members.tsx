import React, { useState, useEffect } from 'react';
import {
    Search,
    UserPlus,
    Edit2,
    Trash2,
    Mail,
    Phone,
    Calendar,
    ExternalLink,
    RefreshCw,
    AlertCircle
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useMemberStore } from '../store/useMemberStore';
import { MemberStatus, type Member } from '../types';
import { format } from 'date-fns';

const Members: React.FC = () => {
    const { members, addMember, updateMember, deleteMember, fetchMembers, isLoading, error } = useMemberStore();

    useEffect(() => {
        fetchMembers();
    }, [fetchMembers]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMember, setEditingMember] = useState<Member | null>(null);
    const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null);

    const filteredMembers = members.filter(member =>
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.phone.includes(searchQuery)
    );

    const handleEdit = (member: Member) => {
        setEditingMember(member);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        setDeletingMemberId(id);
    };

    const MemberForm = () => {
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

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (editingMember) {
                updateMember(editingMember.id, formData);
            } else {
                addMember(formData);
            }
            setIsModalOpen(false);
            setEditingMember(null);
        };

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label="Full Name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. John Doe"
                    required
                />
                <div className="grid grid-cols-2 gap-4">
                    <Input
                        label="Email Address"
                        type="email"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@example.com"
                        required
                    />
                    <Input
                        label="Phone Number"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+1-555-0000"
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
                    <Button type="submit" className="flex-1">
                        {editingMember ? 'Update Member' : 'Register Member'}
                    </Button>
                    <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
                        Cancel
                    </Button>
                </div>
            </form>
        );
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-white flex items-center">
                    Member Directory
                    {isLoading && <RefreshCw className="w-5 h-5 ml-4 animate-spin text-primary-500" />}
                </h1>
                <Button onClick={() => { setEditingMember(null); setIsModalOpen(true); }}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add New Member
                </Button>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center mb-6">
                    <AlertCircle className="w-5 h-5 mr-3" />
                    {error}
                </div>
            )}

            <Card className="!p-4 bg-slate-800/40">
                <div className="relative">
                    <Input
                        placeholder="Search by name, email, or phone..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        icon={<Search className="w-4 h-4" />}
                        className="!bg-slate-900/40 !border-slate-700/50"
                    />
                </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMembers.map((member) => (
                    <Card key={member.id} className="group relative overflow-hidden" hover>
                        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="sm" className="!p-1.5 bg-slate-900/50 hover:bg-primary-600" onClick={() => handleEdit(member)}>
                                <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" className="!p-1.5 bg-slate-900/50 hover:bg-red-600" onClick={() => handleDelete(member.id)}>
                                <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center border border-primary-500/30">
                                <span className="text-xl font-bold text-primary-400">
                                    {member.name.charAt(0)}
                                </span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-bold text-white truncate">{member.name}</h3>
                                <Badge variant={member.status === 'Active' ? 'success' : member.status === 'Suspended' ? 'danger' : 'default'} className="mt-1">
                                    {member.status}
                                </Badge>
                            </div>
                        </div>

                        <div className="mt-6 space-y-3">
                            <div className="flex items-center gap-3 text-sm text-slate-400">
                                <Mail className="w-4 h-4 text-primary-400" />
                                <span className="truncate">{member.email}</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-slate-400">
                                <Phone className="w-4 h-4 text-primary-400" />
                                <span>{member.phone}</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-slate-400">
                                <Calendar className="w-4 h-4 text-primary-400" />
                                <span>Joined {format(member.membershipDate, 'MMM yyyy')}</span>
                            </div>
                        </div>

                        <div className="mt-6 pt-6 border-t border-slate-700/50 flex justify-between items-center">
                            <p className="text-xs text-slate-500">ID: {member.id}</p>
                            <Button variant="ghost" size="sm" className="text-xs text-primary-400 hover:text-primary-300 !p-0">
                                View History
                                <ExternalLink className="w-3 h-3 ml-1" />
                            </Button>
                        </div>
                    </Card>
                ))}
                {filteredMembers.length === 0 && (
                    <div className="col-span-full py-20 text-center">
                        <div className="inline-flex p-4 rounded-full bg-slate-800/40 mb-4">
                            <Search className="w-8 h-8 text-slate-600" />
                        </div>
                        <p className="text-slate-400 text-lg">No members found matching your criteria</p>
                    </div>
                )}
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingMember(null); }}
                title={editingMember ? 'Update Member Profile' : 'New Member Registration'}
                size="md"
            >
                <MemberForm />
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={!!deletingMemberId}
                onClose={() => setDeletingMemberId(null)}
                title="Confirm Removal"
                size="sm"
            >
                <div className="space-y-4">
                    <p className="text-slate-300">
                        Are you sure you want to remove this member? This action cannot be undone.
                    </p>
                    <div className="flex gap-3 justify-end">
                        <Button variant="secondary" onClick={() => setDeletingMemberId(null)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-red-500 hover:bg-red-600 text-white"
                            onClick={() => {
                                if (deletingMemberId) {
                                    deleteMember(deletingMemberId);
                                    setDeletingMemberId(null);
                                }
                            }}
                        >
                            Remove Member
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Members;
