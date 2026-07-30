package com.example.drawlots.data.model

data class Round(
    val id: String = "",
    val materialId: String = "",
    val materialText: String = "",
    val blankMemberId: String = "",
    val createdAt: com.google.firebase.Timestamp? = null
)

