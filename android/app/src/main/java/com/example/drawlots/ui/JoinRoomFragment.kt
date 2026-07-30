package com.example.drawlots.ui

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.navigation.fragment.findNavController
import com.example.drawlots.R
import com.example.drawlots.data.RoomRepository
import com.example.drawlots.databinding.FragmentJoinRoomBinding
import kotlinx.coroutines.launch

class JoinRoomFragment : Fragment() {

    private var _binding: FragmentJoinRoomBinding? = null
    private val binding get() = _binding!!

    private val repo = RoomRepository()

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentJoinRoomBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        binding.btnJoin.setOnClickListener {
            joinRoom()
        }
    }

    private fun joinRoom() {
        val roomId = binding.etRoomId.text.toString().trim()
        val name = binding.etName.text.toString().trim()
        if (roomId.isEmpty()) {
            Toast.makeText(requireContext(), "请填写房间号", Toast.LENGTH_SHORT).show()
            return
        }

        binding.progress.visibility = View.VISIBLE
        binding.btnJoin.isEnabled = false

        lifecycleScope.launch {
            try {
                val memberId = repo.joinRoom(roomId, name)
                binding.progress.visibility = View.GONE
                Toast.makeText(requireContext(), "加入成功", Toast.LENGTH_SHORT).show()

                val bundle = Bundle().apply {
                    putString("roomId", roomId)
                    putString("memberId", memberId)
                    putBoolean("isHost", false)
                }
                findNavController().navigate(
                    R.id.action_join_to_room,
                    bundle
                )
            } catch (e: Exception) {
                binding.progress.visibility = View.GONE
                binding.btnJoin.isEnabled = true
                Toast.makeText(requireContext(), "加入失败：${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}

