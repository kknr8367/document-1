import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { coursesAPI, documentsAPI, videosAPI } from '../services/api';

export default function CoursesScreen({ navigation }) {
  const [courses, setCourses] = useState([]);
  const [courseCounts, setCourseCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setLoading(true);
      console.log('Loading courses...');
      
      // Load courses
      const coursesResponse = await coursesAPI.getAll();
      const coursesData = coursesResponse.data.data || [];
      setCourses(coursesData);
      console.log('Courses loaded:', coursesData);

      // Load documents and videos to count per course
      const [docsResponse, videosResponse] = await Promise.all([
        documentsAPI.getAll(),
        videosAPI.getAll()
      ]);
      
      const documents = docsResponse.data.data || [];
      const videos = videosResponse.data.data || [];
      console.log('Content loaded:', documents.length, 'docs,', videos.length, 'videos');
      
      // Count content per course
      const counts = {};
      documents.forEach(doc => {
        if (doc.course_id) {
          counts[doc.course_id] = (counts[doc.course_id] || 0) + 1;
        }
      });
      videos.forEach(video => {
        if (video.course_id) {
          counts[video.course_id] = (counts[video.course_id] || 0) + 1;
        }
      });
      setCourseCounts(counts);
      console.log('Content counts:', counts);
    } catch (error) {
      console.error('Error loading courses:', error);
      if (Platform.OS === 'web') {
        alert('Failed to load courses. Please try again.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCourses();
  };

  const getCourseEmoji = (slug) => {
    const emojiMap = {
      'sainik': '🎖️',
      'rms': '🎯',
      'navodaya': '📚',
      'beginner-level': '🌟',
      'test-papers': '📝'
    };
    return emojiMap[slug] || '📖';
  };

  const renderCourse = ({ item }) => (
    <TouchableOpacity
      style={styles.moduleCard}
      onPress={() => navigation.navigate('CourseDetail', { 
        courseSlug: item.slug,
        courseName: item.name 
      })}
    >
      <View style={styles.moduleIcon}>
        <Text style={styles.moduleEmoji}>
          {getCourseEmoji(item.slug)}
        </Text>
      </View>
      
      <View style={styles.moduleInfo}>
        <Text style={styles.moduleName}>{item.name}</Text>
        <Text style={styles.moduleDescription} numberOfLines={2}>
          {item.description || 'Exam preparation materials'}
        </Text>
        
        <View style={styles.moduleFooter}>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>
              {courseCounts[item.id] || 0} Materials
            </Text>
          </View>
          <Text style={styles.viewButton}>View →</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading Courses...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Course Categories</Text>
        <Text style={styles.headerSubtitle}>
          Choose your exam preparation course
        </Text>
      </View>

      <FlatList
        data={courses}
        renderItem={renderCourse}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No courses available</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadCourses}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 10,
    color: '#6b7280',
    fontSize: 14,
  },
  header: {
    backgroundColor: '#667eea',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e0e7ff',
  },
  list: {
    padding: 15,
  },
  moduleCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  moduleIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  moduleEmoji: {
    fontSize: 32,
  },
  moduleInfo: {
    flex: 1,
  },
  moduleName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 5,
  },
  moduleDescription: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 10,
  },
  moduleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countBadge: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#667eea',
  },
  viewButton: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
});
