import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { GalleryProduct } from '@/lib/types';

export function useGallery() {
  const [products, setProducts] = useState<GalleryProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchGallery = useCallback(async () => {
    setIsLoading(true);

    const { data } = await supabase
      .from('gallery_products')
      .select('*, images:gallery_items(*)')
      .order('created_at', { ascending: false });

    setProducts((data as unknown as GalleryProduct[]) || []);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchGallery();
  }, [fetchGallery]);

  return { products, isLoading, refresh: fetchGallery };
}
