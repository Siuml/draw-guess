package com.example.drawlots.data

import com.example.drawlots.data.model.Material
import com.example.drawlots.data.model.Member
import com.example.drawlots.data.model.Room
import com.example.drawlots.data.model.Round
import com.example.drawlots.data.model.RoundResult
import com.google.firebase.Timestamp
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.tasks.await
import kotlin.random.Random

class RoomRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
) {

    // 创建房间并返回 roomId 与 hostId
    suspend fun createRoom(hostName: String): Pair<String, String> {
        val rooms = db.collection("rooms")
        val roomRef = rooms.document() // 随机 id
        val roomId = roomRef.id

        val membersRef = roomRef.collection("members").document()
        val hostId = membersRef.id

        val room = Room(
            hostId = hostId,
            mode = Room.MODE_ONE_BLANK_OTHERS_SAME,
            status = Room.STATUS_WAITING,
            createdAt = Timestamp.now()
        )

        db.runBatch { batch ->
            batch.set(roomRef, room)
            val member = Member(
                id = hostId,
                name = hostName.ifBlank { "房主" },
                isHost = true,
                online = true
            )
            batch.set(membersRef, member)
        }.await()

        return roomId to hostId
    }

    // 加入房间，返回 memberId
    suspend fun joinRoom(roomId: String, name: String): String {
        val roomRef = db.collection("rooms").document(roomId)
        val snapshot = roomRef.get().await()
        if (!snapshot.exists()) {
            throw IllegalArgumentException("房间不存在")
        }

        val membersRef = roomRef.collection("members").document()
        val memberId = membersRef.id
        val member = Member(
            id = memberId,
            name = name.ifBlank { "玩家" },
            isHost = false,
            online = true
        )
        membersRef.set(member).await()
        return memberId
    }

    // 上传 Excel 解析得到的素材列表
    suspend fun uploadMaterials(roomId: String, texts: List<String>) {
        val roomRef = db.collection("rooms").document(roomId)
        val materialsRef = roomRef.collection("materials")

        db.runBatch { batch ->
            texts.forEach { text ->
                val doc = materialsRef.document()
                val material = Material(
                    id = doc.id,
                    text = text,
                    used = false
                )
                batch.set(doc, material)
            }
        }.await()
    }

    // 监听成员列表变化
    fun listenMembers(
        roomId: String,
        onChanged: (List<Member>) -> Unit
    ): ListenerRegistration {
        val roomRef = db.collection("rooms").document(roomId)
        return roomRef.collection("members")
            .addSnapshotListener { snapshot, _ ->
                if (snapshot == null) return@addSnapshotListener
                val members = snapshot.documents.mapNotNull { it.toObject(Member::class.java) }
                onChanged(members)
            }
    }

    // 模式一：一人白板，其他人同一内容
    suspend fun startRoundMode1(roomId: String) {
        val roomRef = db.collection("rooms").document(roomId)
        val membersSnap = roomRef.collection("members").get().await()
        val members = membersSnap.documents.mapNotNull { it.toObject(Member::class.java) }
            .filter { it.online }

        if (members.isEmpty()) throw IllegalStateException("当前没有在线成员")

        val materialsSnap = roomRef.collection("materials")
            .whereEqualTo("used", false)
            .get()
            .await()

        val materials = materialsSnap.documents.mapNotNull { it.toObject(Material::class.java) }
        if (materials.isEmpty()) throw IllegalStateException("素材已用完，请重置")

        val material = materials.random()
        val blankMember = members.random()

        val roundsRef = roomRef.collection("rounds")
        val roundDoc = roundsRef.document()
        val roundId = roundDoc.id

        val round = Round(
            id = roundId,
            materialId = material.id,
            materialText = material.text,
            blankMemberId = blankMember.id,
            createdAt = Timestamp.now()
        )

        val materialDoc = roomRef.collection("materials").document(material.id)

        db.runBatch { batch ->
            batch.set(roundDoc, round)
            members.forEach { member ->
                val type =
                    if (member.id == blankMember.id) RoundResult.TYPE_BLANK else RoundResult.TYPE_CONTENT
                val text = if (type == RoundResult.TYPE_BLANK) "白板" else material.text
                val result = RoundResult(type = type, text = text)
                val resultDoc =
                    roundDoc.collection("results").document(member.id.ifBlank { Random.nextInt().toString() })
                batch.set(resultDoc, result)
            }
            batch.update(materialDoc, "used", true)
        }.await()
    }

    // 监听最新一轮的结果（针对某个成员）
    fun listenLatestResultForMember(
        roomId: String,
        memberId: String,
        onChanged: (Round?, RoundResult?) -> Unit
    ): ListenerRegistration {
        val roomRef = db.collection("rooms").document(roomId)
        return roomRef.collection("rounds")
            .orderBy("createdAt", com.google.firebase.firestore.Query.Direction.DESCENDING)
            .limit(1)
            .addSnapshotListener { snapshot, _ ->
                if (snapshot == null || snapshot.isEmpty) {
                    onChanged(null, null)
                    return@addSnapshotListener
                }
                val roundDoc = snapshot.documents.first()
                val round = roundDoc.toObject(Round::class.java)
                if (round == null) {
                    onChanged(null, null)
                    return@addSnapshotListener
                }
                roundDoc.reference.collection("results")
                    .document(memberId)
                    .addSnapshotListener { rs, _ ->
                        if (rs == null || !rs.exists()) {
                            onChanged(round, null)
                        } else {
                            val result = rs.toObject(RoundResult::class.java)
                            onChanged(round, result)
                        }
                    }
            }
    }

    // 监听历史轮次列表
    fun listenRounds(
        roomId: String,
        onChanged: (List<Round>) -> Unit
    ): ListenerRegistration {
        val roomRef = db.collection("rooms").document(roomId)
        return roomRef.collection("rounds")
            .orderBy("createdAt", com.google.firebase.firestore.Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, _ ->
                if (snapshot == null) return@addSnapshotListener
                val rounds = snapshot.documents.mapNotNull { it.toObject(Round::class.java) }
                onChanged(rounds)
            }
    }

    // 重置素材 used 标志
    suspend fun resetMaterials(roomId: String) {
        val roomRef = db.collection("rooms").document(roomId)
        val materialsSnap = roomRef.collection("materials").get().await()
        db.runBatch { batch ->
            materialsSnap.documents.forEach { doc ->
                batch.update(doc.reference, "used", false)
            }
        }.await()
    }
}

