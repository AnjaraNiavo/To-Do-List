from django.test import TestCase
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import DailyTaskCompletion, Task

# Create your tests here.


class DailyTaskCompletionTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="daily-task-user", password="test-password")
        self.client.force_authenticate(user=self.user)
        self.task = Task.objects.create(
            owner=self.user,
            title="CyberSecurity",
            repeat_daily=True,
        )
        self.completion_url = reverse(
            "daily-task-completion",
            kwargs={"task_pk": self.task.pk},
        )

    def test_completion_is_saved_independently_for_each_day(self):
        first_day = "2026-11-02"
        second_day = "2026-11-03"

        first_response = self.client.put(
            self.completion_url,
            {"date": first_day, "completed": True},
            format="json",
        )
        second_response = self.client.put(
            self.completion_url,
            {"date": second_day, "completed": True},
            format="json",
        )

        self.assertEqual(first_response.status_code, status.HTTP_200_OK)
        self.assertEqual(second_response.status_code, status.HTTP_200_OK)
        self.assertEqual(DailyTaskCompletion.objects.filter(task=self.task).count(), 2)

        reopen_response = self.client.put(
            self.completion_url,
            {"date": first_day, "completed": False},
            format="json",
        )
        self.assertEqual(reopen_response.status_code, status.HTTP_200_OK)
        self.assertFalse(
            DailyTaskCompletion.objects.filter(task=self.task, date=first_day).exists()
        )
        self.assertTrue(
            DailyTaskCompletion.objects.filter(task=self.task, date=second_day).exists()
        )

    def test_completion_list_only_returns_requested_date_range(self):
        DailyTaskCompletion.objects.create(task=self.task, date="2026-11-02")
        DailyTaskCompletion.objects.create(task=self.task, date="2026-11-09")

        response = self.client.get(
            reverse("daily-task-completions"),
            {"start": "2026-11-02", "end": "2026-11-08"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["completions"],
            [{"task_id": str(self.task.pk), "date": "2026-11-02"}],
        )

    def test_invalid_completion_payload_is_rejected(self):
        response = self.client.put(
            self.completion_url,
            {"date": "not-a-date", "completed": "true"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(DailyTaskCompletion.objects.filter(task=self.task).exists())

    def test_task_can_be_created_with_a_due_date_earlier_this_week(self):
        response = self.client.post(
            reverse("task-list"),
            {"title": "Earlier this week", "due_date": "2026-11-02"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
