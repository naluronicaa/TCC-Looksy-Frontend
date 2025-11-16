import { StyleSheet, Platform } from 'react-native';

export default StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? 30 : 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 100, 
  },
  header: {
    marginBottom: 20,
    marginTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#966D46', 
  },
  cardContainer: {
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#eee',
  },
  metricTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#5D4D47', 
    marginBottom: 8,
  },
  metricText: {
    fontSize: 16,
    color: '#331307',
  },
  warningCard: {
    backgroundColor: '#e8caad', 
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#d9e1e8',
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#5D4D47',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 16,
    color: '#331307',
    marginBottom: 5,
  },
  donateButton: {
    backgroundColor: '#966D46',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 15,
  },
  donateButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '80%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#966D46',
    marginBottom: 10,
  },
  linkButton: {
    width: '100%',
    backgroundColor: '#e8caad',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginVertical: 5,
    alignItems: 'center',
  },

  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  linkText: {
    color: '#331307',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 15,
  },

});