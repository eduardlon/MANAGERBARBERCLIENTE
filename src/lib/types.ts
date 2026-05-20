// ============================================
// Database types for Manager Barber Supabase
// ============================================

export type AppRole = 'client' | 'staff' | 'admin';
export type ClientSegment = 'barberia' | 'spa' | 'estilista';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Profile {
  id: string;
  full_name: string | null;
  role: AppRole;
  customer_segment: ClientSegment | null;
  phone: string | null;
  avatar_url: string | null;
  email: string | null;
  username: string | null;
  is_active: boolean;
  push_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price_cents: number;
  business_line: ClientSegment;
  is_active: boolean;
  category: string | null;
  category_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  business_line: ClientSegment;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Appointment {
  id: string;
  client_id: string;
  staff_id: string;
  service_id: string;
  start_at: string;
  end_at: string;
  status: AppointmentStatus;
  notes: string | null;
  payment_method: 'cash' | 'transfer' | null;
  sale_services: unknown;
  sale_products: unknown;
  total_cents: number;
  created_at: string;
  // Joined fields
  service?: Service;
  staff?: Profile;
}

export interface StaffProfile {
  id: string;
  bio: string | null;
  rating: number;
  is_active: boolean;
  staff_type: 'barber' | 'stylist' | 'spa';
  specialties: string[];
  years_experience: number | null;
  created_at: string;
  updated_at: string;
  // Joined
  profile?: Profile;
}

export interface AvailabilitySlot {
  id: string;
  staff_id: string;
  starts_at: string;
  ends_at: string;
  is_booked: boolean;
  created_at: string;
}

export interface BusinessHours {
  id: string;
  segment: 'barberia' | 'spa';
  day_of_week: number;
  opens_at: string;
  closes_at: string;
  is_open: boolean;
  created_at: string;
}

export interface GalleryProduct {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  features: string | null;
  created_at: string;
  updated_at: string;
  images?: GalleryItem[];
}

export interface GalleryItem {
  id: string;
  image_url: string;
  title: string | null;
  description: string | null;
  category: string | null;
  product_id: string | null;
  created_at: string | null;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price_cents: number;
  stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffService {
  id: string;
  staff_id: string;
  service_id: string;
  created_at: string;
}

// Supabase Database generic type (simplified for client use)
export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      services: { Row: Service; Insert: Partial<Service>; Update: Partial<Service> };
      service_categories: { Row: ServiceCategory; Insert: Partial<ServiceCategory>; Update: Partial<ServiceCategory> };
      appointments: { Row: Appointment; Insert: Partial<Appointment>; Update: Partial<Appointment> };
      staff_profiles: { Row: StaffProfile; Insert: Partial<StaffProfile>; Update: Partial<StaffProfile> };
      staff_services: { Row: StaffService; Insert: Partial<StaffService>; Update: Partial<StaffService> };
      availability_slots: { Row: AvailabilitySlot; Insert: Partial<AvailabilitySlot>; Update: Partial<AvailabilitySlot> };
      business_hours: { Row: BusinessHours; Insert: Partial<BusinessHours>; Update: Partial<BusinessHours> };
      gallery_items: { Row: GalleryItem; Insert: Partial<GalleryItem>; Update: Partial<GalleryItem> };
      gallery_products: { Row: GalleryProduct; Insert: Partial<GalleryProduct>; Update: Partial<GalleryProduct> };
      products: { Row: Product; Insert: Partial<Product>; Update: Partial<Product> };
    };
  };
}

// Helper types
export interface LoyaltyInfo {
  totalCompleted: number;
  freeServicesEarned: number;
  freeServicesRedeemed: number;
  freeServicesAvailable: number;
  progressToNext: number; // 0-10
}
