from django.urls import path

from . import views, relay

urlpatterns = [
    path("jobs/<uuid:request_id>/", relay.Progress.as_view()),
    path("agent/", relay.Machine.as_view()),
    path("programs/", views.Programs.as_view()),
    path("programs/<int:pk>/", views.ProgramDetail.as_view()),
    path("sessions/<int:pk>/start/", views.StartSession.as_view()),
    path("status/", views.Status.as_view()),
    path("conversations/", views.Conversations.as_view()),
    path("conversations/<int:pk>/", views.ConversationDetail.as_view()),
    path("conversations/<int:pk>/messages/", views.Messages.as_view()),
    path("vision/sample/", views.SamplePhoto.as_view()),
    path("vision/", views.Vision.as_view()),
    path("vision/<int:pk>/", views.VisionDetail.as_view()),
    path("vision/<int:pk>/confirm/", views.ConfirmAnalysis.as_view()),
]
