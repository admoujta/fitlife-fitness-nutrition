from django.urls import path

from . import views

urlpatterns = [
    path("status/", views.Status.as_view()),
    path("conversations/", views.Conversations.as_view()),
    path("conversations/<int:pk>/", views.ConversationDetail.as_view()),
    path("conversations/<int:pk>/messages/", views.Messages.as_view()),
    path("vision/sample/", views.SamplePhoto.as_view()),
    path("vision/", views.Vision.as_view()),
    path("vision/<int:pk>/", views.VisionDetail.as_view()),
    path("vision/<int:pk>/confirm/", views.ConfirmAnalysis.as_view()),
]
