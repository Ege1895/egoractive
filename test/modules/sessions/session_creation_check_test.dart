import 'package:egoractive/modules/members/domain/admin_member_summary.dart';
import 'package:egoractive/modules/sessions/domain/session_creation_check.dart';
import 'package:flutter_test/flutter_test.dart';

AdminMemberSummary _member(
  String name, {
  String trainerId = 't1',
  int unplanned = 5,
}) => AdminMemberSummary(
  id: name,
  initials: name[0],
  name: name,
  phone: '',
  trainerName: '',
  trainerId: trainerId,
  remainingSessions: unplanned + 6,
  unplannedSessions: unplanned,
  packageEndDate: '—',
  status: MemberPackageStatus.active,
);

void main() {
  group('sessionCreationBlockFor', () {
    test('antrenör başka antrenörün üyesine seans açamaz, adı söylenir', () {
      final block = sessionCreationBlockFor(
        members: [
          _member('Mert'),
          _member('Adem', trainerId: 't2'),
        ],
        trainerId: 't1',
        isTrainerRole: true,
      );
      expect(block?.reason, SessionCreationBlockReason.memberOfAnotherTrainer);
      expect(block?.memberName, 'Adem');
    });

    test('admin her üyeyi her antrenörle eşleştirebilir', () {
      final block = sessionCreationBlockFor(
        members: [
          _member('Mert'),
          _member('Adem', trainerId: 't2'),
        ],
        trainerId: 't1',
        isTrainerRole: false,
      );
      expect(block, isNull);
    });

    test(
      'listede ders görünse de planlanabilir hakkı 0 olan üye engellenir',
      () {
        final block = sessionCreationBlockFor(
          members: [_member('Mert'), _member('Erdoğan', unplanned: 0)],
          trainerId: 't1',
          isTrainerRole: false,
        );
        expect(block?.reason, SessionCreationBlockReason.noSessionsLeft);
        expect(block?.memberName, 'Erdoğan');
      },
    );

    test('antrenör uyuşmazlığı hak kontrolünden önce gelir', () {
      final block = sessionCreationBlockFor(
        members: [_member('Adem', trainerId: 't2', unplanned: 0)],
        trainerId: 't1',
        isTrainerRole: true,
      );
      expect(block?.reason, SessionCreationBlockReason.memberOfAnotherTrainer);
    });
  });

  test(
    'pickableMembersFor: antrenör yalnızca kendi üyelerini görür, admin hepsini',
    () {
      final all = [_member('Mert'), _member('Adem', trainerId: 't2')];
      expect(
        pickableMembersFor(
          members: all,
          trainerId: 't1',
          isTrainerRole: true,
        ).map((m) => m.name),
        ['Mert'],
      );
      expect(
        pickableMembersFor(members: all, trainerId: 't1', isTrainerRole: false),
        hasLength(2),
      );
    },
  );
}
