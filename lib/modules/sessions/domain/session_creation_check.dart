import '../../members/domain/admin_member_summary.dart';

/// Seans oluşturulmadan ÖNCE, eldeki üye özetleriyle yapılabilen
/// kontroller. Önceden bu durumlar ancak Firestore yazması reddedildikten
/// sonra fark ediliyordu ve hepsi aynı genel "Seans oluşturulamadı"
/// mesajına düşüyordu — hangi üyede neyin eksik olduğu söylenemiyordu.
enum SessionCreationBlockReason {
  /// Antrenör, kendisine bağlı olmayan bir üyeye seans açmaya çalışıyor.
  /// Firestore kuralları buna izin vermiyor (antrenör yalnızca kendi
  /// üyelerinin kaydını okuyabilir). Admin bu kontrolden muaf.
  memberOfAnotherTrainer,

  /// Üyenin henüz takvime girilmemiş hakkı yok. Listede görünen "kalan
  /// ders" takvimde bekleyen dersleri de içerdiği için üye hakkı varmış
  /// gibi görünebilir.
  noSessionsLeft,
}

typedef SessionCreationBlock = ({
  SessionCreationBlockReason reason,
  String memberName,
});

/// [members] arasından seans oluşturmayı engelleyen İLK üyeyi döndürür,
/// engel yoksa `null`. Başka antrenöre bağlı olma kontrolü, hak
/// kontrolünden önce gelir: o durumda üyenin hakkı olsa da seans
/// oluşturulamaz.
SessionCreationBlock? sessionCreationBlockFor({
  required List<AdminMemberSummary> members,
  required String trainerId,
  required bool isTrainerRole,
}) {
  if (isTrainerRole) {
    for (final member in members) {
      if (member.trainerId != trainerId) {
        return (
          reason: SessionCreationBlockReason.memberOfAnotherTrainer,
          memberName: member.name,
        );
      }
    }
  }
  for (final member in members) {
    if (member.unplannedSessions <= 0) {
      return (
        reason: SessionCreationBlockReason.noSessionsLeft,
        memberName: member.name,
      );
    }
  }
  return null;
}

/// Antrenörün seçim listelerinde yalnızca kendi üyeleri görünür; admin
/// salondaki tüm üyeleri görür ve herhangi bir antrenörle eşleştirebilir.
List<AdminMemberSummary> pickableMembersFor({
  required List<AdminMemberSummary> members,
  required String? trainerId,
  required bool isTrainerRole,
}) {
  if (!isTrainerRole || trainerId == null) return members;
  return [
    for (final member in members)
      if (member.trainerId == trainerId) member,
  ];
}
