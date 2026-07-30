package com.example.drawlots.data.model

data class RoundResult(
    val type: String = "",
    val text: String = ""
) {
    val isBlank: Boolean
        get() = type == TYPE_BLANK

    companion object {
        const val TYPE_BLANK = "blank"
        const val TYPE_CONTENT = "content"
    }
}

