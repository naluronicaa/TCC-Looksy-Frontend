import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  Linking
} from 'react-native';
import styles from '../styles/looksyplus-style';
import BottomNavBar from '../components/navigation-bar/NavBar';
import { getDashboardResumo } from '../services/dashService';
import { Ionicons } from '@expo/vector-icons';


export default function LooksyPlusScreen() {

  const [loading, setLoading] = useState(true);
  const [resumo, setResumo] = useState(null);
  const [doacaoModalVisible, setDoacaoModalVisible] = useState(false);

  useEffect(() => {
    const carregarDashboard = async () => {
      setLoading(true);
      try {
        const dados = await getDashboardResumo();
        setResumo(dados);
      } catch (err) {
        Alert.alert('Erro ao buscar métricas', err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };

    carregarDashboard();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Métricas de Uso</Text>
        </View>

        {loading || !resumo ? (
          <View style={{ marginTop: 50 }}>
            <ActivityIndicator color="#966D46" size="large" />
          </View>
        ) : (
          <>
            <View style={styles.cardContainer}>
              <Text style={styles.metricTitle}>Looks com IA</Text>
              <Text style={styles.metricText}>
                Você já gerou <Text style={styles.metricNumber}>{resumo.looks_com_ia}</Text> look{resumo.looks_com_ia === 1 ? '' : 's'} com a ajuda da IA.
              </Text>
            </View>

            <View style={styles.cardContainer}>
              <Text style={styles.metricTitle}>Looks cadastrados manualmente</Text>
              <Text style={styles.metricText}>
                Você salvou <Text style={styles.metricNumber}>{resumo.looks_manualmente}</Text> look{resumo.looks_manualmente === 1 ? '' : 's'} sem IA.
              </Text>
            </View>

            <View style={styles.cardContainer}>
              <Text style={styles.metricTitle}>Looks dessa semana</Text>
              <Text style={styles.metricText}>
                Você planejou <Text style={styles.metricNumber}>{resumo.looks_ultimos_7_dias}</Text> look{resumo.looks_ultimos_7_dias === 1 ? '' : 's'} nessa semana.
              </Text>
            </View>

            <View style={styles.cardContainer}>
              <Text style={styles.metricTitle}>Total de peças cadastradas</Text>
              <Text style={styles.metricText}>
                Seu guarda-roupa tem <Text style={styles.metricNumber}>{resumo.total_pecas}</Text> peça{resumo.total_pecas === 1 ? '' : 's'} cadastrada{resumo.total_pecas === 1 ? '' : 's'}.
              </Text>
            </View>

            {resumo.roupas_muito_recusadas > 0 && (
              <View style={styles.warningCard}>
                <Text style={styles.warningTitle}>Sugestão de Doação</Text>
                <Text style={styles.warningText}>
                  {resumo.roupas_muito_recusadas === 1
                    ? `Uma peça foi recusada mais de 10 vezes:`
                    : `${resumo.roupas_muito_recusadas} peças foram recusadas mais de 10 vezes:`}
                </Text>
                {resumo.nomes_roupas_muito_recusadas.map((nome, idx) => (
                  <Text key={idx} style={[styles.warningText, { fontWeight: 'bold' }]}>
                    {nome}
                  </Text>
                ))}
                <Text style={styles.warningText}>
                  Que tal pensar em doar ou reciclar essas peças? :)
                </Text>
                <TouchableOpacity
                  style={styles.donateButton}
                  onPress={() => setDoacaoModalVisible(true)}
                >
                  <Text style={styles.donateButtonText}>Saiba mais</Text>
                </TouchableOpacity>

              </View>
            )}
          </>
        )}
      </ScrollView>

      <Modal visible={doacaoModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Locais para Doação!</Text>
            <Text style={[styles.optionText, { textAlign: 'center', marginBottom: 10 }]}>
              Escolha um dos locais abaixo para doar suas peças:
            </Text>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() =>
                Linking.openURL('https://www.shoppinganaliafranco.com.br/o-shopping/multiplique-o-bem')
              }
            >
              <View style={styles.linkRow}>
                <Ionicons name="bag-handle-outline" size={18} color="#966D46" />
                <Text style={styles.linkText}>Shopping Anália Franco</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() =>
                Linking.openURL(
                  'https://www.exercitodoacoes.org.br/?utm_source=GA&utm_campaign=GA_RetiramosDoacoes_P&gad_source=1&gad_campaignid=17242158130&gclid=CjwKCAiAt8bIBhBpEiwAzH1w6fvY6DD0zgGto1AQjyswgv4ea5xkJsEzty6oA4mkv9p2ukGhu1B2-BoCfhYQAvD_BwE'
                )
              }
            >
              <View style={styles.linkRow}>
                <Ionicons name="hand-left-outline" size={18} color="#966D46" />
                <Text style={styles.linkText}>Exército de Doações</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => Linking.openURL('https://gerandofalcoes.com/bazar-gf')}
            >
              <View style={styles.linkRow}>
                <Ionicons name="leaf-outline" size={18} color="#966D46" />
                <Text style={styles.linkText}>Gerando Falcões</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() =>
                Linking.openURL(
                  'https://www.youcom.com.br/yc-change?srsltid=AfmBOooz08ufVu_ObDYEsJ8gWnEgSh8XX_m1iIc2HtooG5wmxbU9WnoR'
                )
              }
            >
              <View style={styles.linkRow}>
                <Ionicons name="shirt-outline" size={18} color="#966D46" />
                <Text style={styles.linkText}>Youcom Change</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setDoacaoModalVisible(false)}>
              <Text style={styles.cancelText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>


      <BottomNavBar />
    </SafeAreaView>
  );
}
