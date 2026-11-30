import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'storage/secure_store.dart';
import 'network/dio_client.dart';
import 'app_navigator.dart';
import 'session_signal.dart';

final secureStoreProvider = Provider<SecureStore>((ref) => SecureStore());

final dioProvider = Provider<Dio>((ref) {
  final store = ref.watch(secureStoreProvider);
  return DioClient(store, onUnauthorized: () {
    ref.read(sesionExpiradaSignal.notifier).state++;
    navigatorKey.currentState?.popUntil((r) => r.isFirst);
  }).dio;
});
