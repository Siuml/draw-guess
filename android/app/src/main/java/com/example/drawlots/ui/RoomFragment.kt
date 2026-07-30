package com.example.drawlots.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import com.example.drawlots.data.RoomRepository
import com.example.drawlots.data.model.Member
import com.example.drawlots.data.model.Round
import com.example.drawlots.data.model.RoundResult
import com.example.drawlots.databinding.FragmentRoomBinding
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.launch

class RoomFragment : Fragment() {

    private var _binding: FragmentRoomBinding? = null
    private val binding get() = _binding!!

    private val repo = RoomRepository()

    private var roomId: String = ""
    private var memberId: String = ""
    private var isHost: Boolean = false

    private var membersListener: ListenerRegistration? = null
    private var roundsListener: ListenerRegistration? = null
    private var resultListener: ListenerRegistration? = null

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentRoomBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        roomId = arguments?.getString("roomId").orEmpty()
        memberId = arguments?.getString("memberId").orEmpty()
        isHost = arguments?.getBoolean("isHost") ?: false

        binding.tvRoomId.text = "房间号：$roomId"

        binding.btnStartRound.visibility = if (isHost) View.VISIBLE else View.GONE

        binding.btnStartRound.setOnClickListener {
            startRound()
        }

        binding.btnReset.setOnClickListener {
            resetMaterials()
        }

        subscribeMembers()
        subscribeRounds()
        subscribeMyResult()
    }

    private fun subscribeMembers() {
        membersListener?.remove()
        membersListener = repo.listenMembers(roomId) { members ->
            binding.tvMembers.text = "成员：\n" + members.joinToString(separator = "\n") { formatMember(it) }
        }
    }

    private fun subscribeRounds() {
        roundsListener?.remove()
        roundsListener = repo.listenRounds(roomId) { rounds ->
            if (rounds.isEmpty()) {
                binding.tvRoundHistory.text = "历史：暂无"
            } else {
                val text = buildString {
                    append("历史：\n")
                    rounds.forEachIndexed { index, r ->
                        append("${index + 1}. 内容: ${r.materialText}，白板: ${r.blankMemberId}\n")
                    }
                }
                binding.tvRoundHistory.text = text
            }
        }
    }

    private fun subscribeMyResult() {
        resultListener?.remove()
        resultListener = repo.listenLatestResultForMember(
            roomId = roomId,
            memberId = memberId
        ) { round: Round?, result: RoundResult? ->
            if (round == null || result == null) {
                binding.tvCurrentResult.text = "当前结果：等待房主开始抽签"
            } else {
                val text = if (result.isBlank) {
                    "当前结果：白板 / 免签"
                } else {
                    "当前结果：${result.text}"
                }
                binding.tvCurrentResult.text = text
            }
        }
    }

    private fun startRound() {
        binding.btnStartRound.isEnabled = false
        lifecycleScope.launch {
            try {
                repo.startRoundMode1(roomId)
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "抽签失败：${e.message}", Toast.LENGTH_LONG).show()
            } finally {
                binding.btnStartRound.isEnabled = true
            }
        }
    }

    private fun resetMaterials() {
        lifecycleScope.launch {
            try {
                repo.resetMaterials(roomId)
                Toast.makeText(requireContext(), "已重置素材", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "重置失败：${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun formatMember(member: Member): String {
        val hostFlag = if (member.isHost) "（房主）" else ""
        return "${member.name}$hostFlag"
    }

    override fun onDestroyView() {
        super.onDestroyView()
        membersListener?.remove()
        roundsListener?.remove()
        resultListener?.remove()
        _binding = null
    }
}

