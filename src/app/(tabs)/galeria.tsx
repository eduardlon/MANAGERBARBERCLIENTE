import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Dimensions, Modal, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTheme } from '@/contexts/ThemeContext';
import { useGallery } from '@/hooks/useGallery';
import { Header } from '@/components/ui/Header';
import { Card } from '@/components/ui/Card';
import { BackgroundGlow } from '../../components/ui/BackgroundGlow';
import { ShootingStars } from '../../components/ui/ShootingStars';
import { Spacing, Typography } from '@/theme';
import type { GalleryProduct } from '@/lib/types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - Spacing.lg * 2 - Spacing.md) / 2;

export default function GaleriaScreen() {
  const { colors } = useTheme();
  const { products, isLoading } = useGallery();
  const [selectedProduct, setSelectedProduct] = useState<GalleryProduct | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const selectedImages = useMemo(() => selectedProduct?.images || [], [selectedProduct]);
  const selectedImage = selectedImages[selectedImageIndex];

  const openProduct = (product: GalleryProduct) => {
    setSelectedProduct(product);
    setSelectedImageIndex(0);
  };

  const closeProduct = () => {
    setSelectedProduct(null);
    setSelectedImageIndex(0);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <BackgroundGlow />
      <ShootingStars />
      <Header />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.Text entering={FadeInDown.delay(80)} style={[styles.title, { color: colors.text }]}>Galeria</Animated.Text>
        <Animated.Text entering={FadeInDown.delay(140)} style={[styles.subtitle, { color: colors.textSecondary }]}>Explora productos, estilos e inspiracion.</Animated.Text>

        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : products.length === 0 ? (
          <Card><Text style={{ color: colors.textSecondary }}>No hay productos en la galeria aun.</Text></Card>
        ) : (
          <View style={styles.grid}>
            {products.map((product, index) => {
              const firstImage = product.images?.[0];
              return (
                <Animated.View key={product.id} entering={FadeInDown.delay(120 + index * 45).springify()} style={{ width: CARD_WIDTH }}>
                  <TouchableOpacity activeOpacity={0.86} onPress={() => openProduct(product)}>
                    <Card style={styles.productCard} variant="glass">
                      {firstImage?.image_url ? (
                        <Image source={{ uri: firstImage.image_url }} style={styles.productImage} resizeMode="cover" />
                      ) : (
                        <View style={[styles.productImage, { backgroundColor: colors.surfaceElevated, justifyContent: 'center', alignItems: 'center' }]}>
                          <Ionicons name="image-outline" size={32} color={colors.textMuted} />
                        </View>
                      )}
                      <View style={styles.productBody}>
                        <Text style={[styles.productTitle, { color: colors.text }]} numberOfLines={2}>{product.title}</Text>
                        {product.category && <Text style={[styles.productCategory, { color: colors.textSecondary }]}>{product.category}</Text>}
                      </View>
                    </Card>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={!!selectedProduct} transparent animationType="fade" onRequestClose={closeProduct}>
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: colors.background, borderColor: colors.surfaceBorder }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={2}>{selectedProduct?.title}</Text>
                {!!selectedProduct?.category && <Text style={[styles.modalCategory, { color: colors.primary }]}>{selectedProduct.category}</Text>}
              </View>
              <TouchableOpacity onPress={closeProduct} style={[styles.closeButton, { backgroundColor: colors.surface }]}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalContent}>
              {selectedImage?.image_url ? (
                <Image source={{ uri: selectedImage.image_url }} style={styles.heroImage} resizeMode="cover" />
              ) : (
                <View style={[styles.heroImage, { backgroundColor: colors.surfaceElevated, justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons name="image-outline" size={42} color={colors.textMuted} />
                </View>
              )}

              {selectedImages.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnailRow}>
                  {selectedImages.map((image, index) => (
                    <TouchableOpacity
                      key={image.id || image.image_url || index}
                      onPress={() => setSelectedImageIndex(index)}
                      style={[
                        styles.thumbnailButton,
                        {
                          borderColor: selectedImageIndex === index ? colors.primary : colors.surfaceBorder,
                          backgroundColor: colors.surface,
                        },
                      ]}
                    >
                      <Image source={{ uri: image.image_url }} style={styles.thumbnailImage} resizeMode="cover" />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {!!selectedProduct?.description && (
                <View style={[styles.infoBlock, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                  <Text style={[styles.infoTitle, { color: colors.text }]}>Descripcion</Text>
                  <Text style={[styles.infoText, { color: colors.textSecondary }]}>{selectedProduct.description}</Text>
                </View>
              )}

              {!!selectedProduct?.features && (
                <View style={[styles.infoBlock, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                  <Text style={[styles.infoTitle, { color: colors.text }]}>Detalles</Text>
                  <Text style={[styles.infoText, { color: colors.textSecondary }]}>{selectedProduct.features}</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 100 },
  title: { ...Typography.h1, marginBottom: Spacing.xs },
  subtitle: { ...Typography.subtitle, marginBottom: Spacing.xxl },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  productCard: { width: '100%', padding: 0, overflow: 'hidden' },
  productImage: { width: '100%', height: CARD_WIDTH, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  productBody: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  productTitle: { fontSize: 14, fontWeight: '800', lineHeight: 18 },
  productCategory: { fontSize: 12, marginTop: 4, fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modal: { maxHeight: SCREEN_HEIGHT * 0.88, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 14 },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  modalCategory: { fontSize: 13, fontWeight: '800', marginTop: 4 },
  closeButton: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modalContent: { paddingHorizontal: 20, paddingBottom: 28 },
  heroImage: { width: '100%', height: SCREEN_WIDTH * 0.72, borderRadius: 20 },
  thumbnailRow: { gap: 10, paddingVertical: 14 },
  thumbnailButton: { width: 72, height: 72, borderRadius: 14, borderWidth: 2, overflow: 'hidden' },
  thumbnailImage: { width: '100%', height: '100%' },
  infoBlock: { borderRadius: 18, borderWidth: 1, padding: 16, marginTop: 12 },
  infoTitle: { fontSize: 15, fontWeight: '900', marginBottom: 8 },
  infoText: { fontSize: 14, lineHeight: 21 },
});
