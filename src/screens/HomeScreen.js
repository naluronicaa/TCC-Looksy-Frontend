import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import BottomNavBar from '../components/navigation-bar/NavBar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import WeatherInfo from '../components/weather-info/WeatherInfo';
import RecentLooksCarousel from '../components/looks/looks';
import styles from '../styles/home-styles';
import { useUsuario } from '../contexts/UserContext';
import { verificarTemRoupas } from '../services/clothesService'; 

export default function HomeScreen({ navigation }) {
  const [showSubscriptionBanner, setShowSubscriptionBanner] = useState(false);
  const [selectedLook, setSelectedLook] = useState(null);
  const [temRoupas, setTemRoupas] = useState(null); 
  const { usuario } = useUsuario();

  useEffect(() => {
    checkSubscriptionBanner();
    fetchTemRoupas();
  }, []);

  const checkSubscriptionBanner = async () => {
    const hasSeenBanner = await AsyncStorage.getItem('seenSubscriptionBanner');
    if (!hasSeenBanner) {
      setShowSubscriptionBanner(true);
      await AsyncStorage.setItem('seenSubscriptionBanner', 'true');
    }
  };

  const fetchTemRoupas = async () => {
    try {
      const response = await verificarTemRoupas();
      setTemRoupas(response.tem_roupas);
    } catch (error) {
      //console.error('Erro ao verificar roupas:', error);
      setTemRoupas(false); 
    }
  };

  if (temRoupas === null) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#966D46" />
        <Text style={{ marginTop: 10 }}>Carregando...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Olá {usuario?.nome}, explore seus Looks!</Text>
        </View>

        {!temRoupas && (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ fontSize: 16, marginBottom: 12, textAlign: 'center' }}>
              Você ainda não cadastrou nenhuma peça no seu guarda-roupa.
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: '#966D46',
                paddingVertical: 14,
                paddingHorizontal: 24,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}
              onPress={() => navigation.navigate('Adicionar')} 
            >
              <Ionicons name="shirt-outline" size={22} color="#fff" style={{ marginRight: 8 }} />
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
                Vamos começar preenchendo seu guarda-roupa?
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {temRoupas && (
          <>
            <View style={styles.infoArea}>
              <WeatherInfo />
            </View>

            <Text style={styles.sectionTitle}>☺︎ Look Recente</Text>
            {selectedLook ? (
              <View style={styles.mainLookArea}>
                <Image
                  source={
                    selectedLook.imagem_uri?.startsWith('data:image')
                      ? { uri: selectedLook.imagem_uri }
                      : require('../../assets/placeholders/clothes-placeholder.jpg')
                  }
                  style={styles.mainLookImage}
                />
                <Text style={styles.mainLookTitle}>
                  {selectedLook.titulo} - {new Date(selectedLook.data_uso).toLocaleDateString('pt-BR')}
                </Text>
              </View>
            ) : (
              <Text style={[styles.mainLookTitle, { marginLeft: 20 }]}>
                Selecione um look abaixo para exibir aqui.
              </Text>
            )}

            <Text style={styles.sectionTitle}>❤︎ Looks que você curtiu recentemente</Text>
            <RecentLooksCarousel onSelectLook={(look) => setSelectedLook(look)} />

            <View style={{ height: 100 }} />
          </>
        )}
      </ScrollView>

      <BottomNavBar activeTab="Home" />
      <View style={{ height: 100 }} />
    </SafeAreaView>
  );
}
