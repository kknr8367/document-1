/**
 * Enhanced Course Detail Screen
 * Shows documents and videos tabs with purchase functionality
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { 
  getCourseBySlug, 
  getDocumentsByCourse, 
  getVideosByCourse,
  createPurchaseOrder,
  verifyPayment,
  getDocumentAccessUrl,
  getVideoStreamUrl,
  formatPrice,
  formatFileSize,
  formatDuration 
} from '../services/api-enhanced';

const CourseDetailEnhancedScreen = ({ route, navigation }) => {
  const { courseSlug } = route.params;
  
  const [activeTab, setActiveTab] = useState('documents'); // 'documents' or 'videos'
  const [course, setCourse] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(null);

  useEffect(() => {
    loadCourseData();
  }, [courseSlug]);

  const loadCourseData = async () => {
    try {
      setLoading(true);
      
      // Load course info
      const courseData = await getCourseBySlug(courseSlug);
      setCourse(courseData.data);

      // Load documents and videos
      const [docsData, videosData] = await Promise.all([
        getDocumentsByCourse(courseSlug),
        getVideosByCourse(courseSlug)
      ]);

      setDocuments(docsData.data.documents || []);
      setVideos(videosData.data.videos || []);
    } catch (error) {
      console.error('Load course error:', error);
      Alert.alert('Error', 'Failed to load course content');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (contentId, contentType, price) => {
    try {
      setPurchasing(contentId);

      // Create order
      const orderData = await createPurchaseOrder([
        { content_id: contentId, content_type: contentType }
      ]);

      // Here you would integrate Razorpay SDK
      // For now, showing alert
      Alert.alert(
        'Payment Required',
        `Amount: ${formatPrice(price)}\n\nIntegrate Razorpay payment here`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Pay (Demo)',
            onPress: async () => {
              // Demo: Simulate successful payment
              try {
                await verifyPayment({
                  order_id: orderData.data.order_id,
                  razorpay_payment_id: 'demo_payment_id',
                  razorpay_order_id: orderData.data.razorpay_order_id || 'demo',
                  razorpay_signature: 'demo_signature'
                });

                Alert.alert('Success', 'Purchase completed! Reloading content...');
                loadCourseData();
              } catch (error) {
                Alert.alert('Error', 'Payment verification failed');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Purchase error:', error);
      Alert.alert('Error', 'Failed to initiate purchase');
    } finally {
      setPurchasing(null);
    }
  };

  const handleAccessDocument = async (document) => {
    if (!document.is_purchased) {
      handlePurchase(document.id, 'DOCUMENT', document.price);
      return;
    }

    try {
      const accessData = await getDocumentAccessUrl(document.id);
      // Open document with signed URL
      // You would use a PDF viewer library here
      Alert.alert('Document Access', 'Open document with: ' + accessData.data.url);
    } catch (error) {
      Alert.alert('Error', 'Failed to access document');
    }
  };

  const handleAccessVideo = async (video) => {
    if (!video.is_purchased) {
      handlePurchase(video.id, 'VIDEO', video.price);
      return;
    }

    try {
      const streamData = await getVideoStreamUrl(video.id);
      // Play video with signed URL
      // You would use a video player here
      navigation.navigate('VideoPlayer', { 
        videoUrl: streamData.data.stream_url,
        title: video.title 
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to access video');
    }
  };

  const renderDocumentItem = ({ item }) => (
    <TouchableOpacity
      style={styles.contentItem}
      onPress={() => handleAccessDocument(item)}
      disabled={purchasing === item.id}
    >
      <View style={styles.contentIcon}>
        <Text style={styles.iconText}>📄</Text>
      </View>
      
      <View style={styles.contentInfo}>
        <Text style={styles.contentTitle}>{item.title}</Text>
        {item.description && (
          <Text style={styles.contentDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <View style={styles.contentMeta}>
          {item.file_size && (
            <Text style={styles.metaText}>{formatFileSize(item.file_size)}</Text>
          )}
          {item.page_count && (
            <Text style={styles.metaText}> • {item.page_count} pages</Text>
          )}
        </View>
      </View>

      <View style={styles.contentAction}>
        {item.is_purchased ? (
          <View style={styles.unlockedBadge}>
            <Text style={styles.unlockedText}>✓ Unlocked</Text>
          </View>
        ) : (
          <View style={styles.priceContainer}>
            <Text style={styles.priceText}>{formatPrice(item.price)}</Text>
            <TouchableOpacity
              style={styles.buyButton}
              disabled={purchasing === item.id}
            >
              {purchasing === item.id ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.buyButtonText}>Buy</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderVideoItem = ({ item }) => (
    <TouchableOpacity
      style={styles.contentItem}
      onPress={() => handleAccessVideo(item)}
      disabled={purchasing === item.id}
    >
      {item.thumbnail_url && (
        <Image
          source={{ uri: item.thumbnail_url }}
          style={styles.videoThumbnail}
          resizeMode="cover"
        />
      )}
      
      <View style={styles.contentIcon}>
        <Text style={styles.iconText}>▶️</Text>
      </View>
      
      <View style={styles.contentInfo}>
        <Text style={styles.contentTitle}>{item.title}</Text>
        {item.description && (
          <Text style={styles.contentDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <View style={styles.contentMeta}>
          {item.duration_seconds && (
            <Text style={styles.metaText}>{formatDuration(item.duration_seconds)}</Text>
          )}
          {item.resolution && (
            <Text style={styles.metaText}> • {item.resolution}</Text>
          )}
        </View>
      </View>

      <View style={styles.contentAction}>
        {item.is_purchased ? (
          <View style={styles.unlockedBadge}>
            <Text style={styles.unlockedText}>✓ Unlocked</Text>
          </View>
        ) : (
          <View style={styles.priceContainer}>
            <Text style={styles.priceText}>{formatPrice(item.price)}</Text>
            <TouchableOpacity
              style={styles.buyButton}
              disabled={purchasing === item.id}
            >
              {purchasing === item.id ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.buyButtonText}>Buy</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Course Header */}
      <View style={styles.header}>
        <Text style={styles.courseName}>{course?.name}</Text>
        {course?.description && (
          <Text style={styles.courseDescription}>{course.description}</Text>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'documents' && styles.activeTab]}
          onPress={() => setActiveTab('documents')}
        >
          <Text style={[styles.tabText, activeTab === 'documents' && styles.activeTabText]}>
            Documents ({documents.length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'videos' && styles.activeTab]}
          onPress={() => setActiveTab('videos')}
        >
          <Text style={[styles.tabText, activeTab === 'videos' && styles.activeTabText]}>
            Videos ({videos.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content List */}
      <FlatList
        data={activeTab === 'documents' ? documents : videos}
        renderItem={activeTab === 'documents' ? renderDocumentItem : renderVideoItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No {activeTab} available yet
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  courseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  courseDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  listContent: {
    padding: 15,
  },
  contentItem: {
    flexDirection: 'row',
    backgroundColor: '#F9F9F9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
  },
  contentIcon: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E5E5E5',
    borderRadius: 25,
  },
  iconText: {
    fontSize: 24,
  },
  videoThumbnail: {
    width: 80,
    height: 60,
    borderRadius: 5,
    marginRight: 10,
  },
  contentInfo: {
    flex: 1,
    marginLeft: 15,
  },
  contentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 5,
  },
  contentDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 5,
  },
  contentMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 12,
    color: '#999',
  },
  contentAction: {
    alignItems: 'flex-end',
  },
  priceContainer: {
    alignItems: 'center',
  },
  priceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 5,
  },
  buyButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 5,
    minWidth: 60,
    alignItems: 'center',
  },
  buyButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  unlockedBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  unlockedText: {
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});

export default CourseDetailEnhancedScreen;
