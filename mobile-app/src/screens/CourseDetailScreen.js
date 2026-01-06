import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  RefreshControl,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { documentsAPI, videosAPI, purchasesAPI } from '../services/api';

export default function CourseDetailScreen({ route, navigation }) {
  const { courseSlug, courseName } = route.params;
  const [documents, setDocuments] = useState([]);
  const [videos, setVideos] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('documents');

  useEffect(() => {
    loadCourseContent();
  }, [courseSlug]);

  const loadCourseContent = async () => {
    try {
      setLoading(true);
      
      const [docsResponse, videosResponse, purchasesResponse] = await Promise.all([
        documentsAPI.getByCourse(courseSlug),
        videosAPI.getByCourse(courseSlug),
        purchasesAPI.getMyPurchases(),
      ]);
      
      // Backend returns { success: true, data: { course: {...}, documents: [...] } }
      const docsData = Array.isArray(docsResponse.data?.data?.documents) ? docsResponse.data.data.documents : [];
      const videosData = Array.isArray(videosResponse.data?.data?.videos) ? videosResponse.data.data.videos : [];
      const purchasesData = Array.isArray(purchasesResponse.data?.data) ? purchasesResponse.data.data : [];
      
      setDocuments(docsData);
      setVideos(videosData);
      setPurchases(purchasesData);
      
      console.log('Loaded:', docsData.length, 'documents and', videosData.length, 'videos, and', purchasesData.length, 'purchases');
    } catch (error) {
      console.error('Load course content error:', error);
      Alert.alert('Error', 'Failed to load course content');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCourseContent();
  };

  const isPurchased = (contentId, contentType) => {
    return purchases.some(p => 
      p.content_id === contentId && 
      p.content_type === contentType &&
      p.payment_status === 'completed'
    );
  };

  const handlePurchase = async (item, contentType) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Purchase ${item.title} for Rs.${item.price}?`);
      if (!confirmed) return;
    } else {
      Alert.alert(
        'Confirm Purchase',
        `Purchase ${item.title} for Rs.${item.price}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Buy Now', onPress: () => processPurchase(item, contentType) },
        ]
      );
      return;
    }
    processPurchase(item, contentType);
  };

  const processPurchase = async (item, contentType) => {
    try {
      const response = await purchasesAPI.createPurchase(item.id, contentType, item.price);
      if (response.data.success) {
        Alert.alert('Success', 'Purchase completed successfully!');
        loadCourseContent();
      }
    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('Error', error.response?.data?.error || 'Purchase failed');
    }
  };

  const handleDownload = async (item, contentType) => {
    try {
      const purchased = isPurchased(item.id, contentType);
      if (!purchased) {
        Alert.alert('Purchase Required', 'Please purchase this item to access it.');
        return;
      }
      const response = contentType === 'DOCUMENT' 
        ? await documentsAPI.getAccessUrl(item.id)
        : await videosAPI.getStreamUrl(item.id);
      const url = response.data.data?.url;
      if (url) {
        if (Platform.OS === 'web') {
          window.open(url, '_blank');
        } else {
          await WebBrowser.openBrowserAsync(url);
        }
      } else {
        Alert.alert('Error', 'Unable to access content');
      }
    } catch (error) {
      console.error('Access error:', error);
      Alert.alert('Error', error.response?.data?.error || 'Failed to access content');
    }
  };

  const renderDocumentItem = (doc) => {
    const purchased = isPurchased(doc.id, 'DOCUMENT');
    return (
      <View key={doc.id} style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle} numberOfLines={2}>{doc.title}</Text>
          {purchased && (
            <View style={styles.purchasedBadge}>
              <Text style={styles.purchasedText}>✓ Purchased</Text>
            </View>
          )}
        </View>
        {doc.description && (
          <Text style={styles.itemDescription} numberOfLines={3}>{doc.description}</Text>
        )}
        <View style={styles.itemFooter}>
          <Text style={styles.itemPrice}>Rs.{doc.price}</Text>
          <View style={styles.itemActions}>
            {purchased ? (
              <TouchableOpacity style={[styles.actionButton, styles.downloadButton]} onPress={() => handleDownload(doc, 'DOCUMENT')}>
                <Text style={styles.actionButtonText}>📥 Download</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.actionButton, styles.buyButton]} onPress={() => handlePurchase(doc, 'DOCUMENT')}>
                <Text style={styles.actionButtonText}>🛒 Buy Now</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {doc.file_size && (
          <Text style={styles.itemMeta}>Size: {(doc.file_size / 1024 / 1024).toFixed(2)} MB</Text>
        )}
      </View>
    );
  };

  const renderVideoItem = (video) => {
    const purchased = isPurchased(video.id, 'VIDEO');
    return (
      <View key={video.id} style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle} numberOfLines={2}>{video.title}</Text>
          {purchased && (
            <View style={styles.purchasedBadge}>
              <Text style={styles.purchasedText}>✓ Purchased</Text>
            </View>
          )}
        </View>
        {video.description && (
          <Text style={styles.itemDescription} numberOfLines={3}>{video.description}</Text>
        )}
        <View style={styles.itemFooter}>
          <Text style={styles.itemPrice}>Rs.{video.price}</Text>
          <View style={styles.itemActions}>
            {purchased ? (
              <TouchableOpacity style={[styles.actionButton, styles.watchButton]} onPress={() => handleDownload(video, 'VIDEO')}>
                <Text style={styles.actionButtonText}>▶️ Watch</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.actionButton, styles.buyButton]} onPress={() => handlePurchase(video, 'VIDEO')}>
                <Text style={styles.actionButtonText}>🛒 Buy Now</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {video.duration_seconds > 0 && (
          <Text style={styles.itemMeta}>Duration: {Math.floor(video.duration_seconds / 60)} min</Text>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading course content...</Text>
      </View>
    );
  }

  const currentItems = activeTab === 'documents' ? documents : videos;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{courseName}</Text>
      </View>
      <View style={styles.tabContainer}>
        <TouchableOpacity style={[styles.tab, activeTab === 'documents' && styles.activeTab]} onPress={() => setActiveTab('documents')}>
          <Text style={[styles.tabText, activeTab === 'documents' && styles.activeTabText]}>📄 Documents ({documents.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'videos' && styles.activeTab]} onPress={() => setActiveTab('videos')}>
          <Text style={[styles.tabText, activeTab === 'videos' && styles.activeTabText]}>🎥 Videos ({videos.length})</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {currentItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No {activeTab === 'documents' ? 'documents' : 'videos'} available yet</Text>
          </View>
        ) : (
          currentItems.map(item => activeTab === 'documents' ? renderDocumentItem(item) : renderVideoItem(item))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
  loadingText: { marginTop: 10, fontSize: 16, color: '#666' },
  header: { backgroundColor: '#667eea', paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20 },
  backButton: { color: '#fff', fontSize: 16, marginBottom: 10 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  tab: { flex: 1, paddingVertical: 15, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#667eea' },
  tabText: { fontSize: 16, color: '#666', fontWeight: '500' },
  activeTabText: { color: '#667eea', fontWeight: 'bold' },
  content: { flex: 1, padding: 15 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  emptyText: { fontSize: 16, color: '#999' },
  itemCard: { backgroundColor: '#fff', borderRadius: 12, padding: 15, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  itemTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
  purchasedBadge: { backgroundColor: '#10b981', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  purchasedText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  itemDescription: { fontSize: 14, color: '#666', marginBottom: 12, lineHeight: 20 },
  itemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  itemPrice: { fontSize: 20, fontWeight: 'bold', color: '#667eea' },
  itemActions: { flexDirection: 'row', gap: 10 },
  actionButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, minWidth: 120, alignItems: 'center' },
  buyButton: { backgroundColor: '#667eea' },
  downloadButton: { backgroundColor: '#10b981' },
  watchButton: { backgroundColor: '#f59e0b' },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  itemMeta: { fontSize: 12, color: '#999', marginTop: 8 },
});
