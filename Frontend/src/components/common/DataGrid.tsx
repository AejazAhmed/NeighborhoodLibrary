import React from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { clsx } from 'clsx';

interface DataGridProps<T> {
    data: T[];
    renderItem: (item: T) => React.ReactNode;
    keyExtractor: (item: T) => string;
    isLoading?: boolean;
    loadingSkeletons?: number;
    emptyMessage?: string;
    pagination?: {
        page: number;
        totalPages: number;
        onPageChange: (page: number) => void;
    };
    gridClassName?: string;
}

export function DataGrid<T>({
    data,
    renderItem,
    keyExtractor,
    isLoading,
    loadingSkeletons = 6,
    emptyMessage = "No data found.",
    pagination,
    gridClassName = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
}: DataGridProps<T>) {

    if (isLoading) {
        return (
            <div className={gridClassName}>
                {Array.from({ length: loadingSkeletons }).map((_, i) => (
                    <Card key={i} className="animate-pulse h-64">
                        <div className="flex items-start gap-4 mb-6">
                            <div className="w-12 h-12 rounded-full bg-slate-700"></div>
                            <div className="flex-1 space-y-2">
                                <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                                <div className="h-3 bg-slate-700 rounded w-1/4"></div>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="h-3 bg-slate-700 rounded w-full"></div>
                            <div className="h-3 bg-slate-700 rounded w-5/6"></div>
                            <div className="h-3 bg-slate-700 rounded w-4/6"></div>
                        </div>
                    </Card>
                ))}
            </div>
        );
    }

    if (data.length === 0) {
        return (
            <div className="py-20 text-center">
                <div className="inline-flex p-4 rounded-full bg-slate-800/40 mb-4">
                    <Search className="w-8 h-8 text-slate-600" />
                </div>
                <p className="text-slate-400 text-lg">{emptyMessage}</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className={gridClassName}>
                {data.map((item) => (
                    <React.Fragment key={keyExtractor(item)}>
                        {renderItem(item)}
                    </React.Fragment>
                ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-end gap-2 text-sm text-slate-400 pt-4 border-t border-slate-800/50">
                    <span>Page {pagination.page} of {pagination.totalPages}</span>
                    <div className="flex gap-1">
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={pagination.page <= 1}
                            onClick={() => pagination.onPageChange(pagination.page - 1)}
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={pagination.page >= pagination.totalPages}
                            onClick={() => pagination.onPageChange(pagination.page + 1)}
                        >
                            <ChevronRight className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
