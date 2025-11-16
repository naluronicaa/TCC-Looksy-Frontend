import { StyleSheet, Dimensions, Platform } from 'react-native';

const { width } = Dimensions.get('window');

export default StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? 30 : 10,
  },
  header: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    marginBottom: 10,
    marginTop: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#966D46',
    marginBottom: 10, 
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start', 
  },
  generateButton: {
    backgroundColor: '#966D46',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 10, 
  },
  generateButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 10,
    paddingBottom: 100,
  },
  calendar: {
    borderWidth: 1,
    borderColor: '#d9e1e8',
    borderRadius: 8,
    marginBottom: 20,
    padding: 5,
  },
  lookContainer: {
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#e8caad',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    marginHorizontal: 10,
  },
  lookTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#5D4D47',
    marginBottom: 10,
  },
  lookDescription: {
    fontSize: 16,
    color: '#331307',
    textAlign: 'center',
    marginBottom: 15,
  },
  lookImage: {
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: 8,
    resizeMode: 'cover',
  },
});