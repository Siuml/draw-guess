package com.example.drawlots.ui

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.DocumentsContract
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.navigation.fragment.findNavController
import com.example.drawlots.R
import com.example.drawlots.data.ExcelParser
import com.example.drawlots.data.RoomRepository
import com.example.drawlots.databinding.FragmentCreateRoomBinding
import kotlinx.coroutines.launch

class CreateRoomFragment : Fragment() {

    private var _binding: FragmentCreateRoomBinding? = null
    private val binding get() = _binding!!

    private val repo = RoomRepository()

    private var excelUri: Uri? = null
    private var parsedTexts: List<String> = emptyList()

    private val pickExcelLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            if (result.resultCode == Activity.RESULT_OK) {
                val uri = result.data?.data ?: return@registerForActivityResult
                excelUri = uri
                parseExcel(uri)
            }
        }

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentCreateRoomBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        binding.btnPickExcel.setOnClickListener {
            openExcelPicker()
        }

        binding.btnCreateRoom.setOnClickListener {
            createRoomAndUpload()
        }
    }

    private fun openExcelPicker() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            putExtra(
                Intent.EXTRA_MIME_TYPES,
                arrayOf(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    "application/vnd.ms-excel"
                )
            )
        }
        pickExcelLauncher.launch(intent)
    }

    private fun parseExcel(uri: Uri) {
        val ctx = requireContext()
        binding.progress.visibility = View.VISIBLE
        binding.tvExcelInfo.text = "正在解析 Excel..."
        lifecycleScope.launch {
            try {
                val inputStream = ctx.contentResolver.openInputStream(uri)
                parsedTexts = ExcelParser.parseFirstColumn(inputStream)
                binding.progress.visibility = View.GONE
                if (parsedTexts.isEmpty()) {
                    binding.tvExcelInfo.text = "该文件中第一列表头下没有有效内容，请检查。"
                } else {
                    binding.tvExcelInfo.text = "已解析到 ${parsedTexts.size} 条素材。"
                }
            } catch (e: Exception) {
                binding.progress.visibility = View.GONE
                binding.tvExcelInfo.text = "解析 Excel 失败，请重试。"
            }
        }
    }

    private fun createRoomAndUpload() {
        val name = binding.etName.text.toString().trim()
        if (excelUri == null || parsedTexts.isEmpty()) {
            Toast.makeText(requireContext(), "请先选择并成功解析 Excel 素材", Toast.LENGTH_SHORT).show()
            return
        }

        binding.progress.visibility = View.VISIBLE
        binding.btnCreateRoom.isEnabled = false

        lifecycleScope.launch {
            try {
                val (roomId, hostId) = repo.createRoom(name)
                repo.uploadMaterials(roomId, parsedTexts)
                binding.progress.visibility = View.GONE
                Toast.makeText(requireContext(), "房间创建成功：$roomId", Toast.LENGTH_LONG).show()

                // 跳转到房间页面，并传递 roomId 和 memberId
                val bundle = Bundle().apply {
                    putString("roomId", roomId)
                    putString("memberId", hostId)
                    putBoolean("isHost", true)
                }
                findNavController().navigate(
                    R.id.action_create_to_room,
                    bundle
                )
            } catch (e: Exception) {
                binding.progress.visibility = View.GONE
                binding.btnCreateRoom.isEnabled = true
                Toast.makeText(requireContext(), "创建房间失败：${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}

