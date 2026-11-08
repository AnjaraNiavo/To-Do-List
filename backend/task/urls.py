from django.urls import path
from . import views

urlpatterns = [

    # -- Authentification
    path("auth/register/", views.register,    name="auth-register"),
    path("auth/login/",    views.user_login,  name="auth-login"),
    path("auth/logout/",   views.user_logout, name="auth-logout"),
    path("auth/me/",       views.get_me,      name="auth-me"),

    # -- Tâches
    path("tasks/daily-completions/", views.daily_task_completions, name="daily-task-completions"),
    path("tasks/<uuid:task_pk>/daily-completion/", views.daily_task_completion, name="daily-task-completion"),
    path("tasks/",           views.task_list,   name="task-list"),
    path("tasks/<uuid:pk>/", views.task_detail, name="task-detail"),

    # -- Commentaires
    path("tasks/<uuid:task_pk>/comments/",                    views.comment_create, name="comment-create"),
    path("tasks/<uuid:task_pk>/comments/<uuid:comment_pk>/",  views.comment_delete, name="comment-delete"),

    # -- Projets
    path("projects/",            views.project_list,   name="project-list"),
    path("projects/<uuid:pk>/",  views.project_detail, name="project-detail"),

    # -- Tags
    path("tags/",            views.tag_list,   name="tag-list"),
    path("tags/<uuid:pk>/",  views.tag_detail, name="tag-detail"),

    # -- Statistiques
    path("stats/", views.stats, name="stats"),

    # -- Admin
    path("admin/stats/",         views.admin_stats,       name="admin-stats"),
    path("admin/users/",         views.admin_users,       name="admin-users"),
    path("admin/users/<int:pk>/", views.admin_user_detail, name="admin-user-detail"),
]