import 'package:egoractive/modules/group_sessions/controller/create_group_session_controller.dart';
import 'package:egoractive/modules/trainers/domain/admin_trainer_summary.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'antrenör listesi boşken bile seçilen antrenör kaydedilir (hata regresyonu)',
    () {
      final result = selectedTrainersFor(
        trainerIds: ['t1'],
        storedNames: ['Emre Kaya'],
        knownTrainers: const [],
      );
      expect(result, [(id: 't1', name: 'Emre Kaya')]);
    },
  );

  test(
    'kayıtlı ad yoksa liste yüklüyse oradan tamamlanır, yoksa yine düşürülmez',
    () {
      const trainer = AdminTrainerSummary(
        id: 't2',
        initials: 'U',
        name: 'Umut Kaya',
        phone: '',
        specialties: [],
        memberCount: 0,
      );
      final result = selectedTrainersFor(
        trainerIds: ['t2', 't3'],
        storedNames: const [],
        knownTrainers: const [trainer],
      );
      expect(result, [(id: 't2', name: 'Umut Kaya'), (id: 't3', name: '')]);
    },
  );
}
