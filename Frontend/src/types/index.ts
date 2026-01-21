// Book related types
export interface Book {
    id: string;
    title: string;
    author: string;
    isbn: string;
    category: Category;
    quantity: number;
    available: number;
    publishedYear: number;
    description?: string;
    coverImage?: string;
    authorId?: string;
}

export interface Author {
    id: string;
    name: string;
    biography: string;
    nationality: string;
}

// Member related types
export interface Member {
    id: string;
    name: string;
    email: string;
    phone: string;
    membershipDate: Date;
    status: MemberStatus;
    address?: string;
}

// Transaction related types
export interface Transaction {
    id: string;
    bookId: string;
    memberId: string;
    issueDate: Date;
    dueDate: Date;
    returnDate?: Date;
    status: TransactionStatus;
    fine?: number;
}

// Enums
export enum Category {
    Fiction = 'Fiction',
    NonFiction = 'Non-Fiction',
    Science = 'Science',
    Technology = 'Technology',
    History = 'History',
    Biography = 'Biography',
    SelfHelp = 'Self-Help',
    Business = 'Business',
    Children = 'Children',
    Reference = 'Reference',
}

export enum MemberStatus {
    Active = 'Active',
    Inactive = 'Inactive',
    Suspended = 'Suspended',
}

export enum TransactionStatus {
    Issued = 'Issued',
    Returned = 'Returned',
    Overdue = 'Overdue',
}

// Stats for Dashboard
export interface LibraryStats {
    totalBooks: number;
    issuedBooks: number;
    totalMembers: number;
    overdueBooks: number;
}
