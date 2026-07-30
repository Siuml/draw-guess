package com.example.drawlots.data.model

data class Room(
    val hostId: String = "",
    val mode: String = MODE_ONE_BLANK_OTHERS_SAME,
    val status: String = STATUS_WAITING,
    val createdAt: com.google.firebase.Timestamp? = null
) {
    companion object {
        const val MODE_ONE_BLANK_OTHERS_SAME = "mode1_oneBlank_othersSame"

        const val STATUS_WAITING = "waiting"
        const val STATUS_RUNNING = "running"
        const val STATUS_FINISHED = "finished"
    }
}

