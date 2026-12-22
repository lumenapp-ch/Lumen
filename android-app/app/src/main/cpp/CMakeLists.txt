cmake_minimum_required(VERSION 3.22.1)
project(lumen)
# libnode.so und die Kopfdateien legt werkzeuge/vorbereiten.py aus nodejs-mobile hier ab
add_library(libnode SHARED IMPORTED)
set_target_properties(libnode PROPERTIES IMPORTED_LOCATION ${CMAKE_SOURCE_DIR}/../jniLibs/${ANDROID_ABI}/libnode.so)
add_library(lumen-node SHARED native-lib.cpp)
target_include_directories(lumen-node PRIVATE ${CMAKE_SOURCE_DIR}/libnode/include/node)
find_library(log-lib log)
target_link_libraries(lumen-node libnode ${log-lib})
# Speicherseiten von 16 KB (Pflicht für Google Play, neue Android-Geräte): mit NDK 27 noch von Hand
target_link_options(lumen-node PRIVATE "-Wl,-z,max-page-size=16384" "-Wl,-z,common-page-size=16384")
