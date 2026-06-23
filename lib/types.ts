export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCount: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription: string;
  price: number;
  originalPrice?: number;
  categoryId: string;
  categorySlug: string;
  image: string;
  images: string[];
  sku: string;
  specs: Record<string, string>;
  inStock: boolean;
  featured: boolean;
  bestseller: boolean;
  tags: string[];
}

export interface Branch {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  address: string;
  zip: string;
  phone: string;
  whatsapp: string;
  email: string;
  hours: string;
  services: string[];
  lat: number;
  lng: number;
  featured: boolean;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  category: string;
  image: string;
  readTime: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
