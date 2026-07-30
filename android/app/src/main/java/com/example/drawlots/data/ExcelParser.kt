package com.example.drawlots.data

import android.util.Log
import org.apache.poi.ss.usermodel.WorkbookFactory
import java.io.InputStream

/**
 * Excel 解析工具：
 * - 默认读取第一个工作表
 * - 第一行作为表头跳过
 * - 只取第一列的非空内容
 */
object ExcelParser {

    private const val TAG = "ExcelParser"

    fun parseFirstColumn(inputStream: InputStream?): List<String> {
        if (inputStream == null) return emptyList()
        return try {
            val result = mutableListOf<String>()
            WorkbookFactory.create(inputStream).use { workbook ->
                val sheet = workbook.getSheetAt(0) ?: return emptyList()
                val lastRowNum = sheet.lastRowNum
                // 从第 1 行开始，跳过表头（0）
                for (rowIndex in 1..lastRowNum) {
                    val row = sheet.getRow(rowIndex) ?: continue
                    val cell = row.getCell(0) ?: continue
                    val value = cell.toString().trim()
                    if (value.isNotEmpty()) {
                        result.add(value)
                    }
                }
            }
            result
        } catch (e: Exception) {
            Log.e(TAG, "Failed to parse excel", e)
            emptyList()
        }
    }
}

